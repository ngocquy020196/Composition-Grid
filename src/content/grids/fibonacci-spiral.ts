import type { SpiralOrientation } from '../../types';
import { DrawContext, drawLine, svgEl } from './svg-primitives';

// Pre-computed Fibonacci spiral geometry in normalized golden-rectangle space (161.8 x 100)
const FIBONACCI = (() => {
    const VW = 161.8;
    const VH = 100;
    let x = 0;
    let y = 0;
    let w = VW;
    let h = VH;
    const pathParts: string[] = [];
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];

    for (let i = 0; i < 10; i++) {
        const dir = i % 4;
        let sq: number;
        let toX: number;
        let toY: number;

        switch (dir) {
            case 0:
                sq = h;
                if (i === 0) pathParts.push(`M ${x} ${y + sq}`);
                toX = x + sq;
                toY = y;
                lines.push({ x1: x + sq, y1: y, x2: x + sq, y2: y + h });
                pathParts.push(`A ${sq} ${sq} 0 0 1 ${toX} ${toY}`);
                x += sq;
                w -= sq;
                break;
            case 1:
                sq = w;
                toX = x + sq;
                toY = y + sq;
                lines.push({ x1: x, y1: y + sq, x2: x + w, y2: y + sq });
                pathParts.push(`A ${sq} ${sq} 0 0 1 ${toX} ${toY}`);
                y += sq;
                h -= sq;
                break;
            case 2:
                sq = h;
                toX = x + w - sq;
                toY = y + h;
                lines.push({ x1: x + w - sq, y1: y, x2: x + w - sq, y2: y + h });
                pathParts.push(`A ${sq} ${sq} 0 0 1 ${toX} ${toY}`);
                w -= sq;
                break;
            case 3:
                sq = w;
                toX = x;
                toY = y + h - sq;
                lines.push({ x1: x, y1: y + h - sq, x2: x + w, y2: y + h - sq });
                pathParts.push(`A ${sq} ${sq} 0 0 1 ${toX} ${toY}`);
                h -= sq;
                break;
        }
    }

    return { path: pathParts.join(' '), lines, vw: VW, vh: VH };
})();

function getSpiralTransform(orientation: SpiralOrientation, width: number, height: number): string {
    const sx = width / FIBONACCI.vw;
    const sy = height / FIBONACCI.vh;
    switch (orientation) {
        case 0:
            return `translate(0, 0) scale(${sx}, ${sy})`;
        case 1:
            return `translate(${width}, 0) scale(${-sx}, ${sy})`;
        case 2:
            return `translate(${width}, ${height}) scale(${-sx}, ${-sy})`;
        case 3:
            return `translate(0, ${height}) scale(${sx}, ${-sy})`;
    }
}

function appendSpiralPath(
    group: SVGGElement,
    stroke: string,
    strokeWidth: number,
    dashArray?: string,
    isHalo = false,
) {
    const path = svgEl('path');
    path.setAttribute('d', FIBONACCI.path);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', String(strokeWidth));
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    if (isHalo) {
        path.setAttribute('data-cg-role', 'halo');
    }
    if (dashArray) path.setAttribute('stroke-dasharray', dashArray);
    group.appendChild(path);
}

export function renderFibonacciSpiral(ctx: DrawContext, orientation: SpiralOrientation): void {
    const group = svgEl('g');
    group.setAttribute('data-cg-grid', 'fibonacci');
    group.setAttribute('data-cg-orientation', String(orientation));
    group.setAttribute('transform', getSpiralTransform(orientation, ctx.width, ctx.height));

    for (const l of FIBONACCI.lines) {
        drawLine(ctx, l.x1, l.y1, l.x2, l.y2, 0.5, 0.4, group);
    }

    const mainSw = ctx.lineSize * 1.5;
    if (ctx.autoContrast) {
        appendSpiralPath(group, ctx.contrastColor, mainSw + 1.6, ctx.dashArray, true);
    }
    appendSpiralPath(group, ctx.lineColor, mainSw, ctx.dashArray, false);

    ctx.svg.appendChild(group);
}
