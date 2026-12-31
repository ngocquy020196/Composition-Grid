import type { DiagonalMode, TriangleOrientation } from '../../types';
import { DrawContext, drawDot, drawLine } from './svg-primitives';

/**
 * Renders the true Golden Triangle composition guide (Lightroom / Photoshop standard):
 * - Main diagonal across the frame (`orientation = 0` for `/`, `orientation = 1` for `\`).
 * - Two altitude segments dropped perpendicularly (exact 90 degrees in Euclidean pixel space)
 *   from the two opposite corners onto the main diagonal, yielding two distinct power points
 *   on non-square frames.
 */
export function renderGoldenTriangle(ctx: DrawContext, orientation: TriangleOrientation): void {
    const W = ctx.width;
    const H = ctx.height;
    const denom = W * W + H * H;
    if (denom === 0) return;

    const t1 = (H * H) / denom;
    const t2 = (W * W) / denom;

    const isSlash = orientation === 0;
    const [ax, ay, bx, by] = isSlash ? [0, H, W, 0] : [0, 0, W, H];
    const [c1x, c1y, c2x, c2y] = isSlash ? [0, 0, W, H] : [0, H, W, 0];

    drawLine(ctx, ax, ay, bx, by);

    const p1x = Number((ax + t1 * (bx - ax)).toFixed(3));
    const p1y = Number((ay + t1 * (by - ay)).toFixed(3));
    const p2x = Number((ax + t2 * (bx - ax)).toFixed(3));
    const p2y = Number((ay + t2 * (by - ay)).toFixed(3));

    drawLine(ctx, c1x, c1y, p1x, p1y, 0.85, 0.8);
    drawLine(ctx, c2x, c2y, p2x, p2y, 0.85, 0.8);

    drawDot(ctx, p1x, p1y);
    if (Math.hypot(p2x - p1x, p2y - p1y) >= 1) {
        drawDot(ctx, p2x, p2y);
    }
}

/**
 * Renders Diagonal composition guides in two standard photography modes:
 * - `'cross'` (Camera Viewfinder standard): Two corner-to-corner diagonals intersecting at exact center `(W/2, H/2)`.
 * - `'bisector'` (Westhoff / Lightroom Diagonal Method): Four 45-degree corner bisectors.
 */
export function renderDiagonalGuide(ctx: DrawContext, mode: DiagonalMode = 'cross'): void {
    const W = ctx.width;
    const H = ctx.height;
    if (W <= 0 || H <= 0) return;

    if (mode === 'cross') {
        drawLine(ctx, 0, H, W, 0);
        drawLine(ctx, 0, 0, W, H);
        drawDot(ctx, Number((W / 2).toFixed(3)), Number((H / 2).toFixed(3)));
        return;
    }

    const s = Math.min(W, H);
    drawLine(ctx, 0, 0, s, s);
    drawLine(ctx, 0, H, s, H - s);
    drawLine(ctx, W, 0, W - s, s);
    drawLine(ctx, W, H, W - s, H - s);

    if (W >= H) {
        const half = Number((H / 2).toFixed(3));
        const rightX = Number((W - H / 2).toFixed(3));
        drawDot(ctx, half, half);
        if (Math.abs(rightX - half) >= 1) {
            drawDot(ctx, rightX, half);
        }
    } else {
        const half = Number((W / 2).toFixed(3));
        const bottomY = Number((H - W / 2).toFixed(3));
        drawDot(ctx, half, half);
        if (Math.abs(bottomY - half) >= 1) {
            drawDot(ctx, half, bottomY);
        }
    }
}
