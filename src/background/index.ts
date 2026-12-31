// Background service worker for Composition Grid extension.
// Operates with zero "tabs" permission: receives active tab hostname from content scripts.

import { loadLocaleMessages, t } from '../i18n';
import { isValidLocaleCode, resolveStoredLanguage, type LocaleCode } from '../types';
import { MSG, TabInfoResponse } from '../constants/messages';
import { isHostAllowed, normalizeHost, SiteRuleState } from '../utils/site-rules';

const MENU_ID = 'toggle-grid';
const tabHostCache = new Map<number, string>();

async function applyMenuTitle(language: LocaleCode) {
    await loadLocaleMessages(language);
    chrome.contextMenus.update(MENU_ID, { title: t('toggleGrid', language) });
}

async function getSiteRuleState(): Promise<SiteRuleState> {
    const result = await chrome.storage.sync.get({
        siteMode: 'all',
        blockList: [],
        allowList: [],
    });
    return {
        siteMode: result.siteMode as SiteRuleState['siteMode'],
        blockList: Array.isArray(result.blockList) ? (result.blockList as string[]) : [],
        allowList: Array.isArray(result.allowList) ? (result.allowList as string[]) : [],
    };
}

async function syncMenuVisibilityForHost(hostname?: string) {
    if (!hostname) {
        chrome.contextMenus.update(MENU_ID, { visible: true });
        return;
    }
    const rules = await getSiteRuleState();
    const allowed = isHostAllowed(hostname, rules);
    chrome.contextMenus.update(MENU_ID, { visible: allowed });
}

async function refreshMenuForTab(tabId: number) {
    const cached = tabHostCache.get(tabId);
    if (cached !== undefined) {
        await syncMenuVisibilityForHost(cached);
        return;
    }
    try {
        const info = (await chrome.tabs.sendMessage(tabId, {
            type: MSG.GET_TAB_INFO,
        })) as TabInfoResponse | undefined;
        const host = info?.hostname ? normalizeHost(info.hostname) : '';
        if (host) {
            tabHostCache.set(tabId, host);
        }
        await syncMenuVisibilityForHost(host || undefined);
    } catch {
        // Restricted tab (chrome://, about:, Web Store, or unloaded file://)
        await syncMenuVisibilityForHost(undefined);
    }
}

chrome.runtime.onInstalled.addListener((details) => {
    chrome.contextMenus.create({
        id: MENU_ID,
        title: t('toggleGrid', 'auto'),
        contexts: ['image'],
    });

    chrome.storage.sync.get({ language: 'auto', forceEnglish: false }, (result) => {
        void applyMenuTitle(resolveStoredLanguage(result));
    });

    if (details.reason === 'install') {
        chrome.runtime.openOptionsPage();
    }
});

chrome.runtime.onMessage.addListener((message: { type?: string; hostname?: string }, sender) => {
    if (sender.id !== chrome.runtime.id) return;
    if (sender.frameId !== undefined && sender.frameId !== 0) return;
    if (message?.type !== MSG.SYNC_HOST || typeof message.hostname !== 'string') return;

    const tabId = sender.tab?.id;
    const host = normalizeHost(message.hostname);
    if (tabId !== undefined) {
        if (host) {
            tabHostCache.set(tabId, host);
        } else {
            tabHostCache.delete(tabId);
        }
    }
    if (sender.tab?.active) {
        void syncMenuVisibilityForHost(host || undefined);
    }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync') return;

    if (changes.language) {
        const rawNext = changes.language.newValue;
        const nextLang: LocaleCode = isValidLocaleCode(rawNext) ? rawNext : 'auto';
        void applyMenuTitle(nextLang);
    } else if (changes.forceEnglish) {
        void applyMenuTitle(changes.forceEnglish.newValue ? 'en' : 'auto');
    }
    if (changes.siteMode || changes.blockList || changes.allowList) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id !== undefined) {
                void refreshMenuForTab(tabs[0].id);
            }
        });
    }
});

let previousTabId: number | undefined;

chrome.tabs.onActivated.addListener((activeInfo) => {
    if (previousTabId !== undefined && previousTabId !== activeInfo.tabId) {
        chrome.tabs.sendMessage(previousTabId, { type: MSG.TAB_DEACTIVATED }).catch(() => {});
    }

    previousTabId = activeInfo.tabId;
    chrome.tabs.sendMessage(activeInfo.tabId, { type: MSG.TAB_ACTIVATED }).catch(() => {});
    void refreshMenuForTab(activeInfo.tabId);
});

chrome.tabs.onRemoved.addListener((tabId) => {
    tabHostCache.delete(tabId);
    if (previousTabId === tabId) {
        previousTabId = undefined;
    }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) return;
    chrome.tabs.query({ active: true, windowId }, (tabs) => {
        const activeId = tabs[0]?.id;
        if (activeId === undefined) return;
        if (previousTabId !== undefined && previousTabId !== activeId) {
            chrome.tabs.sendMessage(previousTabId, { type: MSG.TAB_DEACTIVATED }).catch(() => {});
        }
        previousTabId = activeId;
        chrome.tabs.sendMessage(activeId, { type: MSG.TAB_ACTIVATED }).catch(() => {});
        void refreshMenuForTab(activeId);
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete') {
        chrome.tabs.sendMessage(tabId, { type: MSG.URL_CHANGED }).catch(() => {});
        if (tab.active) {
            void refreshMenuForTab(tabId);
        }
    }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== MENU_ID || tab?.id === undefined) return;

    chrome.tabs
        .sendMessage(tab.id, {
            type: MSG.TOGGLE_GRID,
            srcUrl: info.srcUrl,
        })
        .catch(() => {});
});

chrome.commands.onCommand.addListener((command) => {
    const messageMap: Record<string, string> = {
        'toggle-grid': MSG.TOGGLE_GRID_ALL,
        'toggle-video': MSG.TOGGLE_VIDEO,
        'toggle-line-style': MSG.TOGGLE_LINE_STYLE,
        'toggle-color': MSG.TOGGLE_COLOR,
    };

    const type = messageMap[command];
    if (!type) return;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id !== undefined) {
            chrome.tabs.sendMessage(tabs[0].id, { type }).catch(() => {});
        }
    });
});
