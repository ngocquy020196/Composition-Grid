import { describe, it, expect } from 'vitest';
import { ASPECT_RATIOS, DEFAULT_SETTINGS, GRID } from './types';
import type { GridType, Settings } from './types';

describe('Types & DEFAULT_SETTINGS', () => {
    it('should have correct default grid types (Rule of Thirds + Center Diagonals)', () => {
        expect(DEFAULT_SETTINGS.gridTypes).toEqual(['thirds', 'diagonal']);
        expect(DEFAULT_SETTINGS.diagonalMode).toBe('cross');
    });

    it('should have opacity in valid range', () => {
        expect(DEFAULT_SETTINGS.opacity).toBeGreaterThanOrEqual(0.1);
        expect(DEFAULT_SETTINGS.opacity).toBeLessThanOrEqual(1);
    });

    it('should default to enabled image overlay and always display mode', () => {
        expect(DEFAULT_SETTINGS.enabled).toBe(true);
        expect(DEFAULT_SETTINGS.videoEnabled).toBe(false);
        expect(DEFAULT_SETTINGS.displayMode).toBe('always');
        expect(DEFAULT_SETTINGS.autoContrast).toBe(false);
        expect(DEFAULT_SETTINGS.triangleOrientation).toBe(0);
        expect(DEFAULT_SETTINGS.aspectRatioPreset).toBe('16:9');
    });

    it('should include all 8 grid types in union and GRID map', () => {
        const allTypes: GridType[] = [
            'thirds',
            'golden',
            'fibonacci',
            'triangle',
            'fifths',
            'center',
            'diagonal',
            'aspect',
        ];
        expect(Object.values(GRID)).toEqual(allTypes);
        for (const type of allTypes) {
            const settings: Settings = { ...DEFAULT_SETTINGS, gridTypes: [type] };
            expect(settings.gridTypes).toContain(type);
        }
    });

    it('should define standard aspect ratio presets', () => {
        expect(ASPECT_RATIOS).toEqual(['16:9', '3:2', '4:5', '1:1', '2.39:1']);
    });

    it('should have valid default colors and sizes', () => {
        expect(DEFAULT_SETTINGS.lineColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(DEFAULT_SETTINGS.dotColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(DEFAULT_SETTINGS.lineSize).toBeGreaterThan(0);
        expect(DEFAULT_SETTINGS.dotSize).toBeGreaterThan(0);
        expect(DEFAULT_SETTINGS.minImageSize).toBeGreaterThanOrEqual(50);
    });
});
