import type { AspectRatioPreset } from '../../types';
import { DrawContext, drawLine, svgEl } from './svg-primitives';

const RATIO_MAP: Record<AspectRatioPreset, number> = {
    '16:9': 16 / 9,
    '3:2': 3 / 2,
    '4:5': 4 / 5,
    '1:1': 1,
    '2.39:1': 2.39,
};

function appendMaskRect(svg: SVGSVGElement, x: number, y: number, w: number, h: number) {
    if (w <= 0.5 || h <= 0.5) return;
    const rect = svgEl('rect');
    rect.setAttribute('x', String(Number(x.toFixed(2))));
    rect.setAttribute('y', String(Number(y.toFixed(2))));
    rect.setAttribute('width', String(Number(w.toFixed(2))));
    rect.setAttribute('height', String(Number(h.toFixed(2))));
    rect.setAttribute('fill', 'rgba(0, 0, 0, 0.28)');
    rect.setAttribute('data-cg-role', 'aspect-mask');
    svg.appendChild(rect);
}

/**
 * Renders a centered Aspect Ratio Crop / Safe-Area frame (`16:9`, `3:2`, `4:5`, `1:1`, `2.39:1`)
 * with subtle letterbox/pillarbox shading and crisp frame borders + corner L-brackets.
 */
export function renderAspectRatioGuide(ctx: DrawContext, preset: AspectRatioPreset): void {
    const W = ctx.width;
    const H = ctx.height;
    if (W <= 0 || H <= 0) return;

    const targetRatio = RATIO_MAP[preset] ?? 16 / 9;
    const currentRatio = W / H;

    let frameW = W;
    let frameH = H;
    let frameX = 0;
    let frameY = 0;

    if (currentRatio > targetRatio) {
        // Wider than target -> pillarbox left & right
        frameH = H;
        frameW = H * targetRatio;
        frameX = (W - frameW) / 2;
        appendMaskRect(ctx.svg, 0, 0, frameX, H);
        appendMaskRect(ctx.svg, frameX + frameW, 0, frameX, H);
    } else if (currentRatio < targetRatio) {
        // Taller than target -> letterbox top & bottom
        frameW = W;
        frameH = W / targetRatio;
        frameY = (H - frameH) / 2;
        appendMaskRect(ctx.svg, 0, 0, W, frameY);
        appendMaskRect(ctx.svg, 0, frameY + frameH, W, frameY);
    }

    const x0 = Number(frameX.toFixed(2));
    const y0 = Number(frameY.toFixed(2));
    const x1 = Number((frameX + frameW).toFixed(2));
    const y1 = Number((frameY + frameH).toFixed(2));

    // Frame outline (4 sides so Auto-Contrast dual-stroke works identically)
    drawLine(ctx, x0, y0, x1, y0);
    drawLine(ctx, x1, y0, x1, y1);
    drawLine(ctx, x1, y1, x0, y1);
    drawLine(ctx, x0, y1, x0, y0);

    // Corner ticks (subtle inner crop marks when frame coincides with image edges)
    const tick = Number(Math.min(frameW, frameH, 120) * 0.08);
    if (tick >= 4) {
        const inset = Math.max(2, ctx.lineSize * 1.5);
        const lx = x0 + inset;
        const rx = x1 - inset;
        const ty = y0 + inset;
        const by = y1 - inset;

        drawLine(ctx, lx, ty, lx + tick, ty, 1.4);
        drawLine(ctx, lx, ty, lx, ty + tick, 1.4);

        drawLine(ctx, rx, ty, rx - tick, ty, 1.4);
        drawLine(ctx, rx, ty, rx, ty + tick, 1.4);

        drawLine(ctx, lx, by, lx + tick, by, 1.4);
        drawLine(ctx, lx, by, lx, by - tick, 1.4);

        drawLine(ctx, rx, by, rx - tick, by, 1.4);
        drawLine(ctx, rx, by, rx, by - tick, 1.4);
    }
}
