import { useEffect, useState } from 'react';
import type { LocaleCode } from '../types';
import { getEffectiveDir, isLocaleLoaded, loadLocaleMessages } from '../i18n';

/**
 * Ensures the selected locale dictionary is loaded from `_locales/<lang>/messages.json`,
 * synchronizes `<html dir="ltr|rtl">`, and returns the active `LocaleCode` ready for `t(key, lang)`.
 */
export function useLocale(language: LocaleCode): LocaleCode {
    const [readyLang, setReadyLang] = useState<LocaleCode>(() =>
        isLocaleLoaded(language) ? language : 'auto',
    );

    useEffect(() => {
        let cancelled = false;
        if (isLocaleLoaded(language)) {
            setReadyLang(language);
        } else {
            void loadLocaleMessages(language).then(() => {
                if (!cancelled) {
                    setReadyLang(language);
                }
            });
        }
        document.documentElement.dir = getEffectiveDir(language);
        return () => {
            cancelled = true;
        };
    }, [language]);

    return isLocaleLoaded(language) ? language : readyLang;
}
