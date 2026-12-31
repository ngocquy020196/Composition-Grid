// Shared SVG primitives and Auto-Contrast dual-stroke helpers for the single-SVG grid renderer.

export const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_STYLE = 'position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden';

export interface DrawContext {
    svg: SVGSVGElement;
    width: number;
    height: number;
    lineColor: string;
    lineSize: number;
    dashArray?: string;
    showDots: boolean;
    dotColor: string;
    dotSize: number;
    autoContrast: boolean;
    contrastColor: string;
    dotContrastColor: string;
}

export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
    return document.createElementNS(SVG_NS, tag);
}

export function createRootSVG(width: number, height: number): SVGSVGElement {
    const svg = svgEl('svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.cssText = SVG_STYLE;
    return svg;
}

/**
 * Computes a high-contrast halo color (dark or light) from a `#rrggbb` / `#rgb` hex color
 * based on perceptual luminance so lines remain legible across both bright highlights and dark shadows.
 */
export function getContrastHaloColor(hexColor: string): string {
    const cleaned = hexColor.trim().replace(/^#/, '');
    let r = 255;
    let g = 255;
    let b = 255;

    if (cleaned.length === 3) {
        r = parseInt(cleaned[0] + cleaned[0], 16);
        g = parseInt(cleaned[1] + cleaned[1], 16);
        b = parseInt(cleaned[2] + cleaned[2], 16);
    } else if (cleaned.length >= 6) {
        r = parseInt(cleaned.slice(0, 2), 16);
        g = parseInt(cleaned.slice(2, 4), 16);
        b = parseInt(cleaned.slice(4, 6), 16);
    }

    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
        return 'rgba(0, 0, 0, 0.65)';
    }

    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.45 ? 'rgba(0, 0, 0, 0.65)' : 'rgba(255, 255, 255, 0.75)';
}

function appendRawLine(
    target: SVGElement,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke: string,
    strokeWidth: number,
    dashArray?: string,
    opacity?: number,
    isHalo = false,
) {
    const line = svgEl('line');
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    line.setAttribute('stroke', stroke);
    line.setAttribute('stroke-width', String(strokeWidth));
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    if (isHalo) {
        line.setAttribute('data-cg-role', 'halo');
    }
    if (dashArray) line.setAttribute('stroke-dasharray', dashArray);
    if (opacity !== undefined) line.setAttribute('opacity', String(opacity));
    target.appendChild(line);
}

export function drawLine(
    ctx: DrawContext,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    widthScale = 1,
    opacity?: number,
    target: SVGElement = ctx.svg,
) {
    const sw = ctx.lineSize * widthScale;
    if (ctx.autoContrast) {
        const haloOpacity = opacity !== undefined ? Math.min(1, opacity * 0.85) : 0.85;
        appendRawLine(
            target,
            x1,
            y1,
            x2,
            y2,
            ctx.contrastColor,
            sw + 1.6,
            ctx.dashArray,
            haloOpacity,
            true,
        );
    }
    appendRawLine(target, x1, y1, x2, y2, ctx.lineColor, sw, ctx.dashArray, opacity, false);
}

export function drawDot(ctx: DrawContext, cx: number, cy: number) {
    if (!ctx.showDots || ctx.dotSize <= 0) return;
    const circle = svgEl('circle');
    circle.setAttribute('cx', String(cx));
    circle.setAttribute('cy', String(cy));
    circle.setAttribute('r', String(ctx.dotSize / 2));
    circle.setAttribute('fill', ctx.dotColor);
    circle.setAttribute('stroke', ctx.autoContrast ? ctx.dotContrastColor : 'rgba(0, 0, 0, 0.45)');
    circle.setAttribute('stroke-width', ctx.autoContrast ? '1.5' : '1');
    circle.setAttribute('vector-effect', 'non-scaling-stroke');
    circle.setAttribute('data-cg-role', 'dot');
    ctx.svg.appendChild(circle);
}
