// Shared tab navigation helpers for Popup and Options UI (zero "tabs" permission required).

export function openExtensionSettingsPage(): void {
    chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
}

export async function openSiteRulesTab(): Promise<void> {
    const optUrl = chrome.runtime.getURL('options.html');
    const matches = await chrome.tabs.query({ url: `${optUrl}*` });
    const existing = matches[0];
    if (existing?.id !== undefined) {
        chrome.tabs.update(existing.id, { url: `${optUrl}#sites`, active: true });
    } else {
        chrome.tabs.create({ url: `${optUrl}#sites` });
    }
}
