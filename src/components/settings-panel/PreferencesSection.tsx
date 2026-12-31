import React, { useEffect, useState } from 'react';
import { SUPPORTED_LOCALES, type LocaleCode, type Settings, type Theme } from '../../types';
import { t } from '../../i18n';

interface PreferencesSectionProps {
    settings: Settings;
    lang: LocaleCode;
    update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
    onOpenSiteRules?: () => void;
    onReset: () => void;
    onReplayTour?: () => void;
    fileAccessAllowed?: boolean | null;
    onOpenExtensionSettings?: () => void;
}

export const PreferencesSection: React.FC<PreferencesSectionProps> = ({
    settings,
    lang,
    update,
    onOpenSiteRules,
    onReset,
    onReplayTour,
    fileAccessAllowed,
    onOpenExtensionSettings,
}) => {
    const [confirmingReset, setConfirmingReset] = useState(false);

    useEffect(() => {
        if (!confirmingReset) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setConfirmingReset(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [confirmingReset]);

    return (
        <>
            <div className="setting-row" data-tour="site-rules">
                {confirmingReset ? (
                    <>
                        <span className="setting-label">{t('confirmResetPrompt', lang)}</span>
                        <div className="reset-confirm-actions">
                            <button
                                type="button"
                                className="reset-btn"
                                onClick={() => setConfirmingReset(false)}
                            >
                                {t('cancel', lang)}
                            </button>
                            <button
                                type="button"
                                className="reset-btn reset-btn-confirm"
                                onClick={() => {
                                    setConfirmingReset(false);
                                    onReset();
                                }}
                            >
                                {t('confirm', lang)}
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        {onOpenSiteRules ? (
                            <button
                                type="button"
                                className="reset-btn active-btn"
                                onClick={onOpenSiteRules}
                            >
                                {t('tabSiteRules', lang)}
                            </button>
                        ) : (
                            <span className="setting-label">{t('resetSettings', lang)}</span>
                        )}
                        <button
                            type="button"
                            className="reset-btn"
                            onClick={() => setConfirmingReset(true)}
                        >
                            {t('resetSettings', lang)}
                        </button>
                    </>
                )}
            </div>

            <div className="divider" />

            <div className="setting-row">
                <span className="setting-label">{t('theme', lang)}</span>
                <div className="segmented-control">
                    {(['dark', 'light'] as Theme[]).map((themeOption) => (
                        <button
                            key={themeOption}
                            type="button"
                            className={settings.theme === themeOption ? 'seg-active' : ''}
                            onClick={() => update('theme', themeOption)}
                        >
                            {t(themeOption, lang)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="setting-row" data-tour="language-theme">
                <span className="setting-label">{t('language', lang)}</span>
                <select
                    className="setting-select"
                    value={settings.language}
                    aria-label={t('language', lang)}
                    onChange={(e) => update('language', e.target.value as LocaleCode)}
                >
                    <option value="auto">{t('langAuto', lang)}</option>
                    {SUPPORTED_LOCALES.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                            {loc.label}
                        </option>
                    ))}
                </select>
            </div>

            {typeof fileAccessAllowed === 'boolean' && onOpenExtensionSettings && (
                <div className="setting-row">
                    <span className="setting-label">{t('localFileAccess', lang)}</span>
                    {fileAccessAllowed ? (
                        <span className="file-status-badge">{t('enabled', lang)}</span>
                    ) : (
                        <button
                            type="button"
                            className="reset-btn"
                            onClick={onOpenExtensionSettings}
                        >
                            {t('fileAccessAction', lang)}
                        </button>
                    )}
                </div>
            )}

            {onReplayTour && (
                <div className="setting-row">
                    <span className="setting-label">{t('tourReplay', lang)}</span>
                    <button type="button" className="reset-btn" onClick={onReplayTour}>
                        {t('tourReplay', lang)}
                    </button>
                </div>
            )}
        </>
    );
};
