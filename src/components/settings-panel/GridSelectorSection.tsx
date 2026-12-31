import React from 'react';
import {
    ASPECT_RATIOS,
    DEFAULT_SETTINGS,
    GRID,
    type AspectRatioPreset,
    type DiagonalMode,
    type GridType,
    type LocaleCode,
    type Settings,
    type SpiralOrientation,
    type TriangleOrientation,
} from '../../types';
import { t } from '../../i18n';
import { ResetIcon, SpiralCornerIcon, TriangleDirectionIcon } from '../icons';

interface GridSelectorSectionProps {
    settings: Settings;
    lang: LocaleCode;
    update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
}

const SPIRAL_LABEL_KEYS = [
    'spiralTopLeft',
    'spiralTopRight',
    'spiralBottomRight',
    'spiralBottomLeft',
] as const;

const TRIANGLE_LABEL_KEYS = ['triangleSlash', 'triangleBackslash'] as const;

const DIAGONAL_MODES: readonly {
    value: DiagonalMode;
    labelKey: 'diagonalCross' | 'diagonal45';
}[] = [
    { value: 'cross', labelKey: 'diagonalCross' },
    { value: 'bisector', labelKey: 'diagonal45' },
];

export const GridSelectorSection: React.FC<GridSelectorSectionProps> = ({
    settings,
    lang,
    update,
}) => {
    const isDefaultSelection =
        settings.gridTypes.length === DEFAULT_SETTINGS.gridTypes.length &&
        DEFAULT_SETTINGS.gridTypes.every((g) => settings.gridTypes.includes(g));

    return (
        <>
            <div className="setting-row setting-row-grid" data-tour="grid-type">
                <div className="setting-label-group">
                    <span className="setting-label">{t('gridType', lang)}</span>
                    {!isDefaultSelection && (
                        <button
                            type="button"
                            className="grid-reset-btn"
                            onClick={() => update('gridTypes', DEFAULT_SETTINGS.gridTypes)}
                            title={t('resetGridType', lang)}
                            aria-label={t('resetGridType', lang)}
                        >
                            <ResetIcon size={13} />
                        </button>
                    )}
                </div>
                <div className="grid-type-selector">
                    {(Object.values(GRID) as GridType[]).map((type) => (
                        <button
                            key={type}
                            type="button"
                            className={settings.gridTypes.includes(type) ? 'seg-active' : ''}
                            onClick={() => {
                                const current = settings.gridTypes;
                                const nextTypes = current.includes(type)
                                    ? current.filter((item) => item !== type)
                                    : [...current, type];
                                if (nextTypes.length > 0) {
                                    update('gridTypes', nextTypes);
                                }
                            }}
                        >
                            {t(type, lang)}
                        </button>
                    ))}
                </div>
            </div>

            {settings.gridTypes.includes(GRID.FIBONACCI) && (
                <div className="setting-row">
                    <span className="setting-label">{t('spiralOrientation', lang)}</span>
                    <div className="segmented-control">
                        {([0, 1, 2, 3] as SpiralOrientation[]).map((orient) => {
                            const dirLabel = t(SPIRAL_LABEL_KEYS[orient], lang);
                            return (
                                <button
                                    key={orient}
                                    type="button"
                                    className={
                                        settings.spiralOrientation === orient ? 'seg-active' : ''
                                    }
                                    onClick={() => update('spiralOrientation', orient)}
                                    title={dirLabel}
                                    aria-label={dirLabel}
                                >
                                    <SpiralCornerIcon orientation={orient} size={14} />
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {settings.gridTypes.includes(GRID.TRIANGLE) && (
                <div className="setting-row">
                    <span className="setting-label">{t('triangleOrientation', lang)}</span>
                    <div className="segmented-control">
                        {([0, 1] as TriangleOrientation[]).map((orient) => {
                            const dirLabel = t(TRIANGLE_LABEL_KEYS[orient], lang);
                            return (
                                <button
                                    key={orient}
                                    type="button"
                                    className={
                                        settings.triangleOrientation === orient ? 'seg-active' : ''
                                    }
                                    onClick={() => update('triangleOrientation', orient)}
                                    title={dirLabel}
                                    aria-label={dirLabel}
                                >
                                    <TriangleDirectionIcon orientation={orient} size={15} />
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {settings.gridTypes.includes(GRID.DIAGONAL) && (
                <div className="setting-row">
                    <span className="setting-label">{t('diagonalMode', lang)}</span>
                    <div className="segmented-control">
                        {DIAGONAL_MODES.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                className={settings.diagonalMode === opt.value ? 'seg-active' : ''}
                                onClick={() => update('diagonalMode', opt.value)}
                            >
                                {t(opt.labelKey, lang)}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {settings.gridTypes.includes(GRID.ASPECT) && (
                <div className="setting-row">
                    <span className="setting-label">{t('aspectRatioPreset', lang)}</span>
                    <select
                        className="setting-select"
                        value={settings.aspectRatioPreset}
                        aria-label={t('aspectRatioPreset', lang)}
                        onChange={(e) =>
                            update('aspectRatioPreset', e.target.value as AspectRatioPreset)
                        }
                    >
                        {ASPECT_RATIOS.map((ratio) => (
                            <option key={ratio} value={ratio}>
                                {ratio}
                            </option>
                        ))}
                    </select>
                </div>
            )}
        </>
    );
};
