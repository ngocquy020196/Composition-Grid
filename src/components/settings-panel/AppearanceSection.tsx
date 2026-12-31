import React from 'react';
import type { LineStyle, LocaleCode, Settings } from '../../types';
import { t } from '../../i18n';
import { SwapIcon } from '../icons';

interface AppearanceSectionProps {
    settings: Settings;
    lang: LocaleCode;
    update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
}

export const AppearanceSection: React.FC<AppearanceSectionProps> = ({ settings, lang, update }) => (
    <>
        <div className="setting-row" data-tour="line-color">
            <span className="setting-label">{t('lineColor', lang)}</span>
            <div className="color-picker-wrapper">
                <div className="color-swatch" style={{ backgroundColor: settings.lineColor }} />
                <input
                    type="color"
                    value={settings.lineColor}
                    aria-label={t('lineColor', lang)}
                    onChange={(e) => update('lineColor', e.target.value)}
                />
            </div>
        </div>

        {settings.showDots && (
            <>
                <div className="setting-row">
                    <span className="setting-label">{t('dotColor', lang)}</span>
                    <div className="color-picker-wrapper">
                        <div
                            className="color-swatch"
                            style={{ backgroundColor: settings.dotColor }}
                        />
                        <input
                            type="color"
                            value={settings.dotColor}
                            aria-label={t('dotColor', lang)}
                            onChange={(e) => update('dotColor', e.target.value)}
                        />
                    </div>
                </div>

                <div className="setting-row">
                    <span className="setting-label">{t('dotSize', lang)}</span>
                    <div className="slider-wrapper">
                        <input
                            type="range"
                            min={2}
                            max={20}
                            step={1}
                            value={settings.dotSize}
                            aria-label={t('dotSize', lang)}
                            onChange={(e) => update('dotSize', Number(e.target.value))}
                        />
                        <span className="slider-value">{settings.dotSize}px</span>
                    </div>
                </div>
            </>
        )}

        <div className="setting-row" data-tour="line-size">
            <span className="setting-label">{t('lineSize', lang)}</span>
            <div className="slider-wrapper">
                <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={settings.lineSize}
                    aria-label={t('lineSize', lang)}
                    onChange={(e) => update('lineSize', Number(e.target.value))}
                />
                <span className="slider-value">{settings.lineSize}px</span>
            </div>
        </div>

        <div className="setting-row">
            <div className="setting-label-group">
                <span className="setting-label">{t('lineStyle', lang)}</span>
                <span className="shortcut-hint">
                    <kbd>Alt</kbd>
                    <span className="shortcut-plus">+</span>
                    <kbd>L</kbd>
                </span>
            </div>
            <div className="segmented-control">
                {(['solid', 'dashed'] as LineStyle[]).map((style) => (
                    <button
                        key={style}
                        type="button"
                        className={settings.lineStyle === style ? 'seg-active' : ''}
                        onClick={() => update('lineStyle', style)}
                    >
                        {t(style, lang)}
                    </button>
                ))}
            </div>
        </div>

        <div className="setting-row" data-tour="opacity">
            <span className="setting-label">{t('opacity', lang)}</span>
            <div className="slider-wrapper">
                <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.opacity}
                    aria-label={t('opacity', lang)}
                    onChange={(e) => update('opacity', Number(e.target.value))}
                />
                <span className="slider-value">{Math.round(settings.opacity * 100)}%</span>
            </div>
        </div>

        <div className="setting-row setting-row-quickcolor" data-tour="quick-color">
            <div className="setting-row-top">
                <div className="setting-label-group">
                    <span className="setting-label">{t('quickColor', lang)}</span>
                    <span className="shortcut-hint">
                        <kbd>Alt</kbd>
                        <span className="shortcut-plus">+</span>
                        <kbd>C</kbd>
                    </span>
                </div>
                <div className="toggle-colors-picker">
                    <div className="color-picker-wrapper">
                        <div
                            className="color-swatch"
                            style={{ backgroundColor: settings.toggleColorA }}
                        />
                        <input
                            type="color"
                            value={settings.toggleColorA}
                            aria-label={`${t('quickColor', lang)} A`}
                            onChange={(e) => update('toggleColorA', e.target.value)}
                        />
                    </div>
                    <span className="toggle-colors-swap">
                        <SwapIcon size={14} />
                    </span>
                    <div className="color-picker-wrapper">
                        <div
                            className="color-swatch"
                            style={{ backgroundColor: settings.toggleColorB }}
                        />
                        <input
                            type="color"
                            value={settings.toggleColorB}
                            aria-label={`${t('quickColor', lang)} B`}
                            onChange={(e) => update('toggleColorB', e.target.value)}
                        />
                    </div>
                </div>
            </div>
            <p className="setting-hint">{t('quickColorHint', lang)}</p>
        </div>

        <div className="setting-row">
            <span className="setting-label">{t('minImageSize', lang)}</span>
            <div className="slider-wrapper">
                <input
                    type="range"
                    min={50}
                    max={500}
                    step={50}
                    value={settings.minImageSize}
                    aria-label={t('minImageSize', lang)}
                    onChange={(e) => update('minImageSize', Number(e.target.value))}
                />
                <span className="slider-value">{settings.minImageSize}px</span>
            </div>
        </div>
    </>
);
