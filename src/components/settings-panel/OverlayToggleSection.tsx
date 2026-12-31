import React from 'react';
import type { DisplayMode, LocaleCode, Settings } from '../../types';
import { t } from '../../i18n';
import { ToggleSwitch } from './ToggleSwitch';

interface OverlayToggleSectionProps {
    settings: Settings;
    lang: LocaleCode;
    update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
}

const DISPLAY_MODES: readonly {
    value: DisplayMode;
    labelKey: 'modeAlways' | 'modeHover' | 'modeAltHover';
}[] = [
    { value: 'always', labelKey: 'modeAlways' },
    { value: 'hover', labelKey: 'modeHover' },
    { value: 'altHover', labelKey: 'modeAltHover' },
];

export const OverlayToggleSection: React.FC<OverlayToggleSectionProps> = ({
    settings,
    lang,
    update,
}) => (
    <>
        <div className="setting-row toggle-row" data-tour="image-overlay">
            <div className="setting-label-group">
                <span className="setting-label">{t('enableGrid', lang)}</span>
                <span className="shortcut-hint">
                    <kbd>Alt</kbd>
                    <span className="shortcut-plus">+</span>
                    <kbd>I</kbd>
                </span>
            </div>
            <ToggleSwitch
                checked={settings.enabled}
                onChange={(next) => update('enabled', next)}
                ariaLabel={t('ariaToggleImage', lang)}
                lang={lang}
            />
        </div>

        <div className="setting-row toggle-row" data-tour="video-overlay">
            <div className="setting-label-group">
                <span className="setting-label">{t('videoEnabled', lang)}</span>
                <span className="shortcut-hint">
                    <kbd>Alt</kbd>
                    <span className="shortcut-plus">+</span>
                    <kbd>V</kbd>
                </span>
            </div>
            <ToggleSwitch
                checked={settings.videoEnabled}
                onChange={(next) => update('videoEnabled', next)}
                ariaLabel={t('ariaToggleVideo', lang)}
                lang={lang}
            />
        </div>

        <div className="setting-row" data-tour="display-mode">
            <span className="setting-label">{t('displayMode', lang)}</span>
            <div className="segmented-control">
                {DISPLAY_MODES.map((m) => (
                    <button
                        key={m.value}
                        type="button"
                        className={settings.displayMode === m.value ? 'seg-active' : ''}
                        onClick={() => update('displayMode', m.value)}
                    >
                        {t(m.labelKey, lang)}
                    </button>
                ))}
            </div>
        </div>

        <div className="setting-row toggle-row">
            <span className="setting-label">{t('showDots', lang)}</span>
            <ToggleSwitch
                checked={settings.showDots}
                onChange={(next) => update('showDots', next)}
                ariaLabel={t('ariaToggleDots', lang)}
                lang={lang}
            />
        </div>

        <div className="setting-row toggle-row" data-tour="auto-contrast">
            <span className="setting-label">{t('autoContrast', lang)}</span>
            <ToggleSwitch
                checked={settings.autoContrast}
                onChange={(next) => update('autoContrast', next)}
                ariaLabel={t('ariaToggleAutoContrast', lang)}
                lang={lang}
            />
        </div>
    </>
);
