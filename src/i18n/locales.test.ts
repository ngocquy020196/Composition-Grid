import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { getEffectiveDir, loadLocaleMessages, t } from './index';
import { SUPPORTED_LOCALES } from '../types';

// public/_locales is the single source of translation content. These tests auto-discover
// every locale folder, so adding a new language (a new _locales/<lang>/messages.json) is
// automatically validated with no test changes needed.

const LOCALES_DIR = resolve(__dirname, '../../public/_locales');

function loadLocale(lang: string): Record<string, { message: string }> {
    const path = resolve(LOCALES_DIR, lang, 'messages.json');
    return JSON.parse(readFileSync(path, 'utf-8'));
}

const langs = readdirSync(LOCALES_DIR).filter((name) => !name.startsWith('.'));
const enKeys = Object.keys(loadLocale('en')).sort();

describe('_locales', () => {
    it('ships at least English', () => {
        expect(langs).toContain('en');
        expect(enKeys.length).toBeGreaterThan(0);
    });

    for (const lang of langs) {
        it(`${lang}/messages.json has the same keys as English`, () => {
            expect(Object.keys(loadLocale(lang)).sort()).toEqual(enKeys);
        });

        it(`${lang}/messages.json has only non-empty strings`, () => {
            const locale = loadLocale(lang);
            for (const key of enKeys) {
                expect(locale[key]?.message).toBeTruthy();
            }
        });
    }

    it('all message keys are valid Chrome i18n identifiers', () => {
        // Chrome requires message names to match /^[A-Za-z0-9_@]+$/
        for (const key of enKeys) {
            expect(key).toMatch(/^[A-Za-z0-9_@]+$/);
        }
    });
});

describe('t() & loadLocaleMessages()', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('lists all _locales folders in SUPPORTED_LOCALES', () => {
        const supportedCodes = SUPPORTED_LOCALES.map((l) => l.code).sort();
        expect(supportedCodes).toEqual([...langs].sort());
    });

    it('forces English when lang = "en"', () => {
        const en = loadLocale('en');
        expect(t('appName', 'en')).toBe(en.appName.message);
        expect(t('thirds', 'en')).toBe(en.thirds.message);
    });

    it('dynamically loads any of the 14 locales at runtime and resolves RTL for Arabic', async () => {
        const viJson = loadLocale('vi');
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
            ok: true,
            json: async () => viJson,
        } as Response);

        await loadLocaleMessages('vi');
        expect(t('appName', 'vi')).toBe('Lưới Bố Cục');
        expect(t('thirds', 'vi')).toBe('Quy Tắc 1/3');
        expect(getEffectiveDir('vi')).toBe('ltr');
        expect(getEffectiveDir('ar')).toBe('rtl');
    });

    it('falls back to English outside the extension (no chrome.i18n)', () => {
        const en = loadLocale('en');
        expect(t('opacity')).toBe(en.opacity.message);
    });
});
