import { GRID } from '../../types';
import { DrawContext, drawDot, drawLine } from './svg-primitives';

const RATIO_POSITIONS = {
    [GRID.THIRDS]: [1 / 3, 2 / 3],
    [GRID.GOLDEN]: [0.381966, 0.618034],
} as const;

const FIFTHS_RATIOS = [0.2, 0.4, 0.6, 0.8] as const;
const FIFTHS_POWER_RATIOS: readonly [number, number][] = [
    [0.2, 0.2],
    [0.2, 0.8],
    [0.8, 0.2],
    [0.8, 0.8],
];

export function renderStandardGrid(ctx: DrawContext, type: 'thirds' | 'golden'): void {
    const [r1, r2] = RATIO_POSITIONS[type];
    const x1 = Number((ctx.width * r1).toFixed(3));
    const x2 = Number((ctx.width * r2).toFixed(3));
    const y1 = Number((ctx.height * r1).toFixed(3));
    const y2 = Number((ctx.height * r2).toFixed(3));

    drawLine(ctx, x1, 0, x1, ctx.height);
    drawLine(ctx, x2, 0, x2, ctx.height);
    drawLine(ctx, 0, y1, ctx.width, y1);
    drawLine(ctx, 0, y2, ctx.width, y2);

    drawDot(ctx, x1, y1);
    drawDot(ctx, x1, y2);
    drawDot(ctx, x2, y1);
    drawDot(ctx, x2, y2);
}

export function renderFifthsGrid(ctx: DrawContext): void {
    for (const r of FIFTHS_RATIOS) {
        const x = Number((ctx.width * r).toFixed(3));
        const y = Number((ctx.height * r).toFixed(3));
        drawLine(ctx, x, 0, x, ctx.height);
        drawLine(ctx, 0, y, ctx.width, y);
    }

    for (const [rx, ry] of FIFTHS_POWER_RATIOS) {
        drawDot(ctx, Number((ctx.width * rx).toFixed(3)), Number((ctx.height * ry).toFixed(3)));
    }
}

export function renderCenterGrid(ctx: DrawContext): void {
    const cx = ctx.width / 2;
    const cy = ctx.height / 2;

    // Main center crosshair
    drawLine(ctx, cx, 0, cx, ctx.height);
    drawLine(ctx, 0, cy, ctx.width, cy);

    // Subtle quarter guidelines
    for (const q of [0.25, 0.75]) {
        const qx = ctx.width * q;
        const qy = ctx.height * q;
        drawLine(ctx, qx, 0, qx, ctx.height, 0.5, 0.25);
        drawLine(ctx, 0, qy, ctx.width, qy, 0.5, 0.25);
    }

    drawDot(ctx, cx, cy);
}
