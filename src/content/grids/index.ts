// Consolidated Single-SVG Vanilla DOM Grid Renderer.
// Renders all enabled composition guides and power dots inside one <svg> element per media box.

import { GRID } from '../../types';
import type { Settings } from '../../types';
import { createRootSVG, DrawContext, getContrastHaloColor } from './svg-primitives';
import { renderCenterGrid, renderFifthsGrid, renderStandardGrid } from './standard-grids';
import { renderFibonacciSpiral } from './fibonacci-spiral';
import { renderDiagonalGuide, renderGoldenTriangle } from './diagonal-triangle';
import { renderAspectRatioGuide } from './aspect-guides';

export function renderGrid(
    container: HTMLElement,
    settings: Settings,
    boxWidth?: number,
    boxHeight?: number,
): void {
    container.textContent = '';

    const {
        gridTypes,
        lineColor,
        lineSize,
        lineStyle,
        dotColor,
        showDots,
        dotSize,
        spiralOrientation,
        triangleOrientation = 0,
        diagonalMode = 'cross',
        aspectRatioPreset = '16:9',
        autoContrast = false,
        opacity,
    } = settings;

    container.style.opacity = String(opacity);

    if (!gridTypes || gridTypes.length === 0) return;

    const width = Math.max(1, Number((boxWidth || container.offsetWidth || 100).toFixed(2)));
    const height = Math.max(1, Number((boxHeight || container.offsetHeight || 100).toFixed(2)));

    const svg = createRootSVG(width, height);
    const ctx: DrawContext = {
        svg,
        width,
        height,
        lineColor,
        lineSize,
        dashArray: lineStyle === 'dashed' ? '6 4' : undefined,
        showDots,
        dotColor,
        dotSize,
        autoContrast,
        contrastColor: getContrastHaloColor(lineColor),
        dotContrastColor: getContrastHaloColor(dotColor),
    };

    for (const type of gridTypes) {
        switch (type) {
            case GRID.THIRDS:
            case GRID.GOLDEN:
                renderStandardGrid(ctx, type);
                break;
            case GRID.FIBONACCI:
                renderFibonacciSpiral(ctx, spiralOrientation);
                break;
            case GRID.TRIANGLE:
                renderGoldenTriangle(ctx, triangleOrientation);
                break;
            case GRID.FIFTHS:
                renderFifthsGrid(ctx);
                break;
            case GRID.CENTER:
                renderCenterGrid(ctx);
                break;
            case GRID.DIAGONAL:
                renderDiagonalGuide(ctx, diagonalMode);
                break;
            case GRID.ASPECT:
                renderAspectRatioGuide(ctx, aspectRatioPreset);
                break;
        }
    }

    container.appendChild(svg);
}
