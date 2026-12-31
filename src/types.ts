export type GridType =
    'thirds' | 'golden' | 'fibonacci' | 'triangle' | 'fifths' | 'center' | 'diagonal' | 'aspect';

export const GRID = {
    THIRDS: 'thirds',
    GOLDEN: 'golden',
    FIBONACCI: 'fibonacci',
    TRIANGLE: 'triangle',
    FIFTHS: 'fifths',
    CENTER: 'center',
    DIAGONAL: 'diagonal',
    ASPECT: 'aspect',
} as const;

export type LocaleCode =
    | 'auto'
    | 'en'
    | 'vi'
    | 'es'
    | 'pt_BR'
    | 'fr'
    | 'de'
    | 'ru'
    | 'ja'
    | 'ko'
    | 'zh_CN'
    | 'zh_TW'
    | 'hi'
    | 'id'
    | 'ar';

export const SUPPORTED_LOCALES: readonly { code: Exclude<LocaleCode, 'auto'>; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'vi', label: 'Tiếng Việt' },
    { code: 'es', label: 'Español' },
    { code: 'pt_BR', label: 'Português (BR)' },
    { code: 'fr', label: 'Français' },
    { code: 'de', label: 'Deutsch' },
    { code: 'ru', label: 'Русский' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'zh_CN', label: '简体中文' },
    { code: 'zh_TW', label: '繁體中文' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'ar', label: 'العربية' },
] as const;

const ALLOWED_EXPLICIT_LOCALES = new Set<string>(SUPPORTED_LOCALES.map((l) => l.code));

export function isValidLocaleCode(value: unknown): value is LocaleCode {
    return typeof value === 'string' && (value === 'auto' || ALLOWED_EXPLICIT_LOCALES.has(value));
}

export function resolveStoredLanguage(raw: Record<string, unknown>): LocaleCode {
    if (isValidLocaleCode(raw.language)) {
        return raw.language;
    }
    if (raw.forceEnglish === true) {
        return 'en';
    }
    return 'auto';
}

export type SpiralOrientation = 0 | 1 | 2 | 3;
export type TriangleOrientation = 0 | 1;
export type DiagonalMode = 'cross' | 'bisector';
export type AspectRatioPreset = '16:9' | '3:2' | '4:5' | '1:1' | '2.39:1';

export const ASPECT_RATIOS: readonly AspectRatioPreset[] = [
    '16:9',
    '3:2',
    '4:5',
    '1:1',
    '2.39:1',
] as const;

export type DisplayMode = 'always' | 'hover' | 'altHover';
export type LineStyle = 'solid' | 'dashed';
export type SiteMode = 'all' | 'block' | 'allow';
export type Theme = 'dark' | 'light';

export interface Settings {
    enabled: boolean;
    videoEnabled: boolean;
    gridTypes: GridType[];
    lineColor: string;
    dotColor: string;
    showDots: boolean;
    dotSize: number;
    lineSize: number;
    lineStyle: LineStyle;
    minImageSize: number;
    siteMode: SiteMode;
    blockList: string[];
    allowList: string[];
    language: LocaleCode;
    forceEnglish: boolean;
    spiralOrientation: SpiralOrientation;
    triangleOrientation: TriangleOrientation;
    diagonalMode: DiagonalMode;
    aspectRatioPreset: AspectRatioPreset;
    displayMode: DisplayMode;
    autoContrast: boolean;
    opacity: number;
    theme: Theme;
    toggleColorA: string;
    toggleColorB: string;
}

export const DEFAULT_SETTINGS: Settings = {
    enabled: true,
    videoEnabled: false,
    gridTypes: [GRID.THIRDS, GRID.DIAGONAL],
    lineColor: '#ffffff',
    dotColor: '#ffffff',
    showDots: true,
    dotSize: 8,
    lineSize: 1,
    lineStyle: 'solid',
    minImageSize: 200,
    siteMode: 'all',
    blockList: [],
    allowList: [],
    language: 'auto',
    forceEnglish: false,
    spiralOrientation: 0,
    triangleOrientation: 0,
    diagonalMode: 'cross',
    aspectRatioPreset: '16:9',
    displayMode: 'always',
    autoContrast: false,
    opacity: 0.75,
    theme: 'dark',
    toggleColorA: '#ffffff',
    toggleColorB: '#000000',
};
