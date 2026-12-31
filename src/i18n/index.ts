// Single source of translations: public/_locales/<lang>/messages.json.
// English is bundled statically as the synchronous fallback; any of the other 13 locales
// is loaded on demand from _locales/<lang>/messages.json with zero extra JS bundle weight.

import enMessages from '../../public/_locales/en/messages.json';
import { isValidLocaleCode, type LocaleCode } from '../types';

export type TranslationKey = keyof typeof enMessages;

type MessageMap = Record<string, { message: string }>;

const localeCache = new Map<string, MessageMap>([['en', enMessages]]);
const inflightLoads = new Map<string, Promise<void>>();

export function isLocaleLoaded(lang: LocaleCode): boolean {
    return lang === 'auto' || localeCache.has(lang);
}

export async function loadLocaleMessages(lang: LocaleCode): Promise<void> {
    if (lang === 'auto' || localeCache.has(lang) || !isValidLocaleCode(lang)) {
        return;
    }

    const existing = inflightLoads.get(lang);
    if (existing) {
        await existing;
        return;
    }

    const loadPromise = (async () => {
        try {
            const url =
                typeof chrome !== 'undefined' && chrome.runtime?.getURL
                    ? chrome.runtime.getURL(`_locales/${lang}/messages.json`)
                    : `/_locales/${lang}/messages.json`;
            const response = await fetch(url);
            if (!response.ok) return;
            const parsed = (await response.json()) as MessageMap;
            if (parsed && typeof parsed === 'object') {
                localeCache.set(lang, parsed);
            }
        } catch {
            // Fall back cleanly to bundled English if fetch is unavailable (e.g. unit test)
        } finally {
            inflightLoads.delete(lang);
        }
    })();

    inflightLoads.set(lang, loadPromise);
    await loadPromise;
}

export function t(key: TranslationKey, lang: LocaleCode = 'auto'): string {
    if (lang === 'auto') {
        if (typeof chrome !== 'undefined' && chrome.i18n?.getMessage) {
            const msg = chrome.i18n.getMessage(key);
            if (msg) return msg;
        }
        return enMessages[key].message;
    }

    const dict = localeCache.get(lang);
    const entry = dict?.[key]?.message;
    if (entry) return entry;

    return enMessages[key].message;
}

export function getEffectiveDir(lang: LocaleCode): 'ltr' | 'rtl' {
    if (lang === 'ar') return 'rtl';
    if (lang === 'auto' && typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage) {
        return chrome.i18n.getUILanguage().toLowerCase().startsWith('ar') ? 'rtl' : 'ltr';
    }
    return 'ltr';
}
