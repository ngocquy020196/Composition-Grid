import React, { useEffect, useState } from 'react';
import type { LocaleCode, Settings } from '../types';
import { MSG, type TabInfoResponse } from '../constants/messages';
import { isHostAllowed, normalizeHost, toggleHostRule } from '../utils/site-rules';
import { t } from '../i18n';
import { CloseIcon, GlobeIcon } from '../components/icons';
import { ToggleSwitch } from '../components/settings-panel';

interface SiteQuickToggleProps {
    settings: Settings;
    lang: LocaleCode;
    updateMany: (patch: Partial<Settings>) => void;
    onOpenExtensionSettings: () => void;
}

export const SiteQuickToggle: React.FC<SiteQuickToggleProps> = ({
    settings,
    lang,
    updateMany,
    onOpenExtensionSettings,
}) => {
    const [activeHost, setActiveHost] = useState<string>('');
    const [showFileHint, setShowFileHint] = useState(false);

    useEffect(() => {
        if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;

        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            const tabId = tabs[0]?.id;
            if (tabId === undefined) return;

            try {
                const info = (await chrome.tabs.sendMessage(tabId, {
                    type: MSG.GET_TAB_INFO,
                })) as TabInfoResponse | undefined;

                if (
                    info &&
                    (info.protocol === 'http:' || info.protocol === 'https:') &&
                    info.hostname
                ) {
                    const cleanHost = normalizeHost(info.hostname);
                    if (cleanHost) {
                        setActiveHost(cleanHost);
                    }
                    return;
                }
                if (info?.protocol === 'file:') {
                    // Content script responded on file:// -> access is already granted
                    return;
                }
            } catch {
                // Content script unreachable: tab is either an internal browser page
                // or a local file:// page when "Allow access to file URLs" is disabled.
                if (chrome.extension?.isAllowedFileSchemeAccess) {
                    chrome.extension.isAllowedFileSchemeAccess((allowed) => {
                        if (!allowed) {
                            chrome.storage.local.get('fileHintDismissed', (res) => {
                                if (!res.fileHintDismissed) {
                                    setShowFileHint(true);
                                }
                            });
                        }
                    });
                }
            }
        });
    }, []);

    if (activeHost) {
        const siteAllowed = isHostAllowed(activeHost, settings);
        return (
            <div className="setting-row site-quick-row" data-tour="current-site">
                <div className="site-quick-info">
                    <GlobeIcon size={14} className="site-quick-icon" />
                    <div className="site-quick-labels">
                        <span className="site-quick-caption">{t('currentSite', lang)}</span>
                        <span className="site-quick-host" title={activeHost}>
                            {activeHost}
                        </span>
                    </div>
                </div>
                <ToggleSwitch
                    checked={siteAllowed}
                    onChange={() => updateMany(toggleHostRule(activeHost, settings))}
                    ariaLabel={t('ariaToggleCurrentSite', lang)}
                    lang={lang}
                />
            </div>
        );
    }

    if (showFileHint) {
        return (
            <div className="file-access-notice">
                <button
                    type="button"
                    className="donate-close"
                    aria-label={t('close', lang)}
                    onClick={() => {
                        setShowFileHint(false);
                        chrome.storage.local.set({ fileHintDismissed: true });
                    }}
                >
                    <CloseIcon size={12} />
                </button>
                <p>{t('fileAccessNotice', lang)}</p>
                <button type="button" onClick={onOpenExtensionSettings}>
                    {t('fileAccessAction', lang)}
                </button>
            </div>
        );
    }

    return null;
};
