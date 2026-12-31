import { Settings, DEFAULT_SETTINGS, resolveStoredLanguage } from '../types';

export async function getSettings(): Promise<Settings> {
    if (typeof chrome === 'undefined' || !chrome.storage?.sync) {
        return { ...DEFAULT_SETTINGS };
    }
    return new Promise((resolve) => {
        chrome.storage.sync.get(null, (raw) => {
            const language = resolveStoredLanguage(raw);
            resolve({
                ...DEFAULT_SETTINGS,
                ...(raw as Partial<Settings>),
                language,
            });
        });
    });
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
    if (typeof chrome === 'undefined' || !chrome.storage?.sync) {
        return;
    }
    return new Promise((resolve) => {
        chrome.storage.sync.set(settings, resolve);
    });
}

export function onSettingsChanged(callback: (newSettings: Settings) => void): () => void {
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) {
        return () => {};
    }
    const listener = (
        _changes: { [key: string]: chrome.storage.StorageChange },
        areaName: string,
    ) => {
        if (areaName !== 'sync') return;
        void getSettings().then(callback);
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
        if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
            chrome.storage.onChanged.removeListener(listener);
        }
    };
}
