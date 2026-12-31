import { describe, it, expect, beforeEach, vi } from 'vitest';
import { acquireParentStyles, calcObjectFitBounds, releaseParentStyles } from './shared';
import {
    registerHoverTarget,
    setHoverDisplayMode,
    unregisterHoverTarget,
} from './hover-controller';
import { ATTR, CSS_HOVER_VISIBLE } from '../constants/dom';

function mockBox(
    el: HTMLElement,
    box: { left?: number; top?: number; width: number; height: number },
) {
    Object.defineProperty(el, 'offsetLeft', { value: box.left ?? 0, configurable: true });
    Object.defineProperty(el, 'offsetTop', { value: box.top ?? 0, configurable: true });
    Object.defineProperty(el, 'offsetWidth', { value: box.width, configurable: true });
    Object.defineProperty(el, 'offsetHeight', { value: box.height, configurable: true });
}

describe('shared DOM helpers & hover controller', () => {
    beforeEach(() => {
        vi.stubGlobal('chrome', {
            runtime: {
                id: 'test-ext-id',
                sendMessage: vi.fn(() => Promise.resolve()),
                onMessage: { addListener: vi.fn() },
            },
            storage: {
                sync: { get: vi.fn(), set: vi.fn() },
                onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
            },
        });
        document.body.textContent = '';
        setHoverDisplayMode('always');
    });

    describe('calcObjectFitBounds', () => {
        it('clamps object-fit: cover to the visible element bounds so grid never overflows', () => {
            const img = document.createElement('img');
            img.style.objectFit = 'cover';
            mockBox(img, { left: 10, top: 20, width: 300, height: 300 });
            document.body.appendChild(img);

            const bounds = calcObjectFitBounds(img, 1200, 600);
            expect(bounds).toEqual({ left: 10, top: 20, width: 300, height: 300 });
        });

        it('calculates letterboxed bounds and respects object-position under object-fit: contain', () => {
            const img = document.createElement('img');
            img.style.objectFit = 'contain';
            img.style.objectPosition = '50% 0%';
            mockBox(img, { left: 0, top: 0, width: 400, height: 400 });
            document.body.appendChild(img);

            // 800x400 (2:1) inside 400x400 aligned to top (0% vertical) -> 400x200 at top=0
            const bounds = calcObjectFitBounds(img, 800, 400);
            expect(bounds).toEqual({ left: 0, top: 0, width: 400, height: 200 });
        });

        it('does not upscale small images under object-fit: scale-down', () => {
            const img = document.createElement('img');
            img.style.objectFit = 'scale-down';
            img.style.objectPosition = 'center center';
            mockBox(img, { left: 0, top: 0, width: 400, height: 400 });
            document.body.appendChild(img);

            // 100x100 natural inside 400x400 scale-down -> stays 100x100 centered at (150, 150)
            const bounds = calcObjectFitBounds(img, 100, 100);
            expect(bounds).toEqual({ left: 150, top: 150, width: 100, height: 100 });
        });
    });

    describe('reference-counted parent styles', () => {
        it('keeps parent position: relative until the last sibling overlay is cleaned up', () => {
            const parent = document.createElement('div');
            document.body.appendChild(parent);
            expect(parent.style.position).toBe('');

            acquireParentStyles(parent, true, true);
            acquireParentStyles(parent, true, true);
            expect(parent.style.position).toBe('relative');
            expect(parent.style.isolation).toBe('isolate');

            // First sibling cleaned up -> second sibling still needs relative positioning
            releaseParentStyles(parent);
            expect(parent.style.position).toBe('relative');
            expect(parent.style.isolation).toBe('isolate');

            // Last sibling cleaned up -> original empty inline styles restored
            releaseParentStyles(parent);
            expect(parent.style.position).toBe('');
            expect(parent.style.isolation).toBe('');
        });
    });

    describe('hover-controller', () => {
        it('reveals overlay on hover in hover mode and requires Alt key in altHover mode', () => {
            const img = document.createElement('img');
            img.setAttribute(ATTR, 'true');
            const overlay = document.createElement('div');
            document.body.appendChild(img);
            document.body.appendChild(overlay);

            registerHoverTarget(img, overlay);
            setHoverDisplayMode('hover');
            expect(document.documentElement.classList.contains('cg-mode-hover')).toBe(true);
            expect(overlay.classList.contains(CSS_HOVER_VISIBLE)).toBe(false);

            img.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            expect(overlay.classList.contains(CSS_HOVER_VISIBLE)).toBe(true);

            // Switch to altHover -> hidden until Alt is pressed
            setHoverDisplayMode('altHover');
            expect(overlay.classList.contains(CSS_HOVER_VISIBLE)).toBe(false);

            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt', altKey: true }));
            expect(overlay.classList.contains(CSS_HOVER_VISIBLE)).toBe(true);

            window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt', altKey: false }));
            expect(overlay.classList.contains(CSS_HOVER_VISIBLE)).toBe(false);

            unregisterHoverTarget(img);
            setHoverDisplayMode('always');
        });
    });
});
