import { describe, it, expect, beforeEach } from 'vitest';
import { renderGrid } from './index';
import { DEFAULT_SETTINGS, GRID } from '../../types';
import type { Settings } from '../../types';

function createContainer(): HTMLElement {
    const el = document.createElement('div');
    document.body.appendChild(el);
    return el;
}

function makeSettings(overrides: Partial<Settings> = {}): Settings {
    return { ...DEFAULT_SETTINGS, ...overrides };
}

function getMainLines(container: HTMLElement) {
    return Array.from(container.querySelectorAll('line')).filter(
        (l) => l.getAttribute('data-cg-role') !== 'halo',
    );
}

function getHaloLines(container: HTMLElement) {
    return Array.from(container.querySelectorAll('line')).filter(
        (l) => l.getAttribute('data-cg-role') === 'halo',
    );
}

function getDotCircles(container: HTMLElement) {
    return container.querySelectorAll('circle[data-cg-role="dot"]');
}

describe('Single-SVG Grid Renderer & Compositional Math', () => {
    let container: HTMLElement;

    beforeEach(() => {
        document.body.textContent = '';
        container = createContainer();
    });

    it('clears previous content, applies opacity, and renders nothing when gridTypes is empty', () => {
        const old = document.createElement('span');
        container.appendChild(old);

        renderGrid(container, makeSettings({ opacity: 0.4 }), 300, 200);
        expect(container.querySelector('span')).toBeNull();
        expect(container.style.opacity).toBe('0.4');

        renderGrid(container, makeSettings({ gridTypes: [] }), 300, 200);
        expect(container.querySelectorAll('svg').length).toBe(0);
    });

    it('consolidates all 8 enabled grid types into a SINGLE <svg> element', () => {
        renderGrid(
            container,
            makeSettings({
                gridTypes: [
                    GRID.THIRDS,
                    GRID.GOLDEN,
                    GRID.FIBONACCI,
                    GRID.TRIANGLE,
                    GRID.FIFTHS,
                    GRID.CENTER,
                    GRID.DIAGONAL,
                    GRID.ASPECT,
                ],
                showDots: true,
            }),
            300,
            200,
        );

        const svgs = container.querySelectorAll('svg');
        expect(svgs.length).toBe(1);
        expect(svgs[0].getAttribute('viewBox')).toBe('0 0 300 200');
        // Zero wrapper/dot divs inside container
        expect(container.querySelectorAll('div').length).toBe(0);
    });

    describe('Rule of Thirds & Golden Ratio', () => {
        it('renders 4 lines and 4 circular SVG dots at 1/3 and 2/3 of frame dimensions', () => {
            renderGrid(
                container,
                makeSettings({ gridTypes: [GRID.THIRDS], showDots: true }),
                300,
                150,
            );
            const lines = getMainLines(container);
            expect(lines.length).toBe(4);
            const x1s = lines.map((l) => l.getAttribute('x1'));
            expect(x1s).toContain('100');
            expect(x1s).toContain('200');
            expect(getDotCircles(container).length).toBe(4);
        });

        it('renders Golden Ratio lines at 38.2% and 61.8%', () => {
            renderGrid(
                container,
                makeSettings({ gridTypes: [GRID.GOLDEN], showDots: false }),
                100,
                100,
            );
            const x1s = getMainLines(container).map((l) => Number(l.getAttribute('x1')));
            expect(x1s.some((v) => Math.abs(v - 38.197) < 0.01)).toBe(true);
            expect(x1s.some((v) => Math.abs(v - 61.803) < 0.01)).toBe(true);
            expect(getDotCircles(container).length).toBe(0);
        });
    });

    describe('True Golden Triangle Geometry', () => {
        it('drops exact 90-degree perpendiculars onto the main diagonal with 2 distinct power points', () => {
            const W = 300;
            const H = 200;
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.TRIANGLE],
                    triangleOrientation: 0,
                    showDots: true,
                }),
                W,
                H,
            );

            const lines = getMainLines(container);
            expect(lines.length).toBe(3);

            // Main diagonal vector: (0, H) -> (W, 0) => d = (W, -H)
            const dx = W;
            const dy = -H;

            // Verify both altitude segments are perpendicular to main diagonal (dot product ~ 0)
            for (const alt of [lines[1], lines[2]]) {
                const vx = Number(alt.getAttribute('x2')) - Number(alt.getAttribute('x1'));
                const vy = Number(alt.getAttribute('y2')) - Number(alt.getAttribute('y1'));
                const dotProduct = vx * dx + vy * dy;
                expect(Math.abs(dotProduct)).toBeLessThan(0.5);
            }

            // Two distinct non-center power points on a 3:2 rectangle
            const dots = getDotCircles(container);
            expect(dots.length).toBe(2);
            const cx0 = Number(dots[0].getAttribute('cx'));
            const cx1 = Number(dots[1].getAttribute('cx'));
            expect(cx0).not.toBe(150);
            expect(cx1).not.toBe(150);
            expect(Math.abs(cx1 - cx0)).toBeGreaterThan(50);
        });

        it('flips main diagonal when triangleOrientation is 1 (`\\`)', () => {
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.TRIANGLE],
                    triangleOrientation: 1,
                    showDots: true,
                }),
                300,
                200,
            );

            const mainDiag = getMainLines(container)[0];
            expect(mainDiag.getAttribute('x1')).toBe('0');
            expect(mainDiag.getAttribute('y1')).toBe('0');
            expect(mainDiag.getAttribute('x2')).toBe('300');
            expect(mainDiag.getAttribute('y2')).toBe('200');
            expect(getDotCircles(container).length).toBe(2);
        });
    });

    describe('Diagonal Guides (Corner-to-Corner Cross & 45-degree Bisectors)', () => {
        it('draws 2 corner-to-corner diagonals crossing at exact center with 1 center dot in cross mode', () => {
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.DIAGONAL],
                    diagonalMode: 'cross',
                    showDots: true,
                }),
                400,
                200,
            );

            const lines = getMainLines(container);
            expect(lines.length).toBe(2);
            expect(lines[0].getAttribute('x1')).toBe('0');
            expect(lines[0].getAttribute('y1')).toBe('200');
            expect(lines[0].getAttribute('x2')).toBe('400');
            expect(lines[0].getAttribute('y2')).toBe('0');
            expect(lines[1].getAttribute('x1')).toBe('0');
            expect(lines[1].getAttribute('y1')).toBe('0');
            expect(lines[1].getAttribute('x2')).toBe('400');
            expect(lines[1].getAttribute('y2')).toBe('200');

            const dots = getDotCircles(container);
            expect(dots.length).toBe(1);
            expect(dots[0].getAttribute('cx')).toBe('200');
            expect(dots[0].getAttribute('cy')).toBe('100');
        });

        it('draws 4 exact 45-degree rays (|dx| === |dy|) on non-square images in bisector mode', () => {
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.DIAGONAL],
                    diagonalMode: 'bisector',
                    showDots: true,
                }),
                400,
                200,
            );

            const lines = getMainLines(container);
            expect(lines.length).toBe(4);
            for (const line of lines) {
                const dx = Math.abs(
                    Number(line.getAttribute('x2')) - Number(line.getAttribute('x1')),
                );
                const dy = Math.abs(
                    Number(line.getAttribute('y2')) - Number(line.getAttribute('y1')),
                );
                expect(dx).toBe(200);
                expect(dy).toBe(200);
            }
            expect(getDotCircles(container).length).toBe(2);
        });
    });

    describe('Aspect Ratio Guides', () => {
        it('renders pillarbox mask rects when image is wider than target aspect ratio', () => {
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.ASPECT],
                    aspectRatioPreset: '1:1',
                    showDots: false,
                }),
                400,
                200,
            );

            const masks = container.querySelectorAll('rect[data-cg-role="aspect-mask"]');
            expect(masks.length).toBe(2);
            expect(masks[0].getAttribute('width')).toBe('100');
        });
    });

    describe('Fibonacci Spiral & Auto-Contrast', () => {
        it('renders Fibonacci spiral inside an SVG <g> group with orientation transform', () => {
            renderGrid(
                container,
                makeSettings({ gridTypes: [GRID.FIBONACCI], spiralOrientation: 2 }),
                323.6,
                200,
            );

            const group = container.querySelector('g[data-cg-grid="fibonacci"]');
            expect(group).not.toBeNull();
            expect(group?.getAttribute('data-cg-orientation')).toBe('2');
            expect(container.querySelector('path')).not.toBeNull();
        });

        it('adds contrasting understroke halo lines when autoContrast is enabled', () => {
            renderGrid(
                container,
                makeSettings({
                    gridTypes: [GRID.THIRDS],
                    lineColor: '#ffffff',
                    autoContrast: true,
                    showDots: false,
                }),
                300,
                200,
            );

            expect(getMainLines(container).length).toBe(4);
            const halos = getHaloLines(container);
            expect(halos.length).toBe(4);
            expect(halos[0].getAttribute('stroke')).toContain('0, 0, 0');
        });
    });
});
