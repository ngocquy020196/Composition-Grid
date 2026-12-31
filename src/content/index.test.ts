import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ATTR, CSS_OVERLAY_ROOT } from '../constants/dom';
import {
    ensureDocumentImageListeners,
    isUiChromeImage,
    resetInjectedImagesForTest,
    shouldInject,
    tryInjectOrDefer,
} from './index';

function configureImageMetrics(
    img: HTMLImageElement,
    metrics: {
        offsetWidth: number;
        offsetHeight: number;
        naturalWidth: number;
        naturalHeight: number;
        complete: boolean;
        currentSrc?: string;
    },
) {
    Object.defineProperty(img, 'offsetLeft', { value: 0, configurable: true });
    Object.defineProperty(img, 'offsetTop', { value: 0, configurable: true });
    Object.defineProperty(img, 'offsetWidth', { value: metrics.offsetWidth, configurable: true });
    Object.defineProperty(img, 'offsetHeight', { value: metrics.offsetHeight, configurable: true });
    Object.defineProperty(img, 'naturalWidth', { value: metrics.naturalWidth, configurable: true });
    Object.defineProperty(img, 'naturalHeight', {
        value: metrics.naturalHeight,
        configurable: true,
    });
    Object.defineProperty(img, 'complete', { value: metrics.complete, configurable: true });
    if (metrics.currentSrc !== undefined) {
        Object.defineProperty(img, 'currentSrc', {
            value: metrics.currentSrc,
            configurable: true,
        });
    }
}

describe('content image load lifecycle & smart filtering (500px / SPA regression suite)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        document.body.textContent = '';
        ensureDocumentImageListeners();
    });

    afterEach(() => {
        resetInjectedImagesForTest();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    describe('isUiChromeImage', () => {
        it('skips genuine avatars, icons, logos, badges, and favicons including camelCase', () => {
            const avatar = document.createElement('img');
            avatar.className = 'photographer-userAvatar';
            expect(isUiChromeImage(avatar)).toBe(true);

            const navIcon = document.createElement('img');
            navIcon.src = 'https://500px.com/assets/icons/share.svg';
            expect(isUiChromeImage(navIcon)).toBe(true);

            const logo = document.createElement('img');
            logo.id = 'header_logo';
            expect(isUiChromeImage(logo)).toBe(true);
        });

        it('never skips real gallery photos with "Iconic" titles or "thumbnail" card classes', () => {
            const photo = document.createElement('img');
            photo.className = 'photo-thumbnail justified-gallery-thumb iconic-shot';
            photo.alt = 'Iconic sunset over Silicon Valley logo-free landscape';
            photo.src = 'https://drscdn.500px.org/photo/110523912/q%3D80_m%3D2000/v2';
            expect(isUiChromeImage(photo)).toBe(false);
        });
    });

    describe('automatic injection on image load & CSS fade-in (zero clicks needed)', () => {
        it('automatically injects grid after load even when img starts at opacity: 0 during React/CSS fade-in', () => {
            const wrapper = document.createElement('div');
            const img = document.createElement('img');
            img.src = 'https://drscdn.500px.org/photo/1001/v2';
            img.style.opacity = '0';
            configureImageMetrics(img, {
                offsetWidth: 900,
                offsetHeight: 600,
                naturalWidth: 2048,
                naturalHeight: 1365,
                complete: true,
            });
            wrapper.appendChild(img);
            document.body.appendChild(wrapper);

            // Native load fires at t=0 while opacity is still 0
            img.dispatchEvent(new Event('load'));
            expect(img.getAttribute(ATTR)).toBeNull();

            // 60ms later, React onLoad / CSS transition updates opacity -> 1 (zero user clicks)
            vi.advanceTimersByTime(60);
            img.style.opacity = '1';
            vi.advanceTimersByTime(60);

            expect(img.getAttribute(ATTR)).toBe('true');
            expect(wrapper.querySelector(`.${CSS_OVERLAY_ROOT}`)).not.toBeNull();
        });

        it('upgrades from LQIP blur placeholder to HD photo on load and re-syncs bounds on in-place lightbox swap', () => {
            const wrapper = document.createElement('div');
            const img = document.createElement('img');
            img.style.objectFit = 'contain';
            img.src = 'https://drscdn.500px.org/photo/1002/blur-32.jpg';

            // 1. Mounts with CSS box 600x600 and a 32x32 LQIP placeholder (complete=true, naturalWidth=32 < 200)
            configureImageMetrics(img, {
                offsetWidth: 600,
                offsetHeight: 600,
                naturalWidth: 32,
                naturalHeight: 32,
                complete: true,
            });
            wrapper.appendChild(img);
            document.body.appendChild(wrapper);

            tryInjectOrDefer(img);
            expect(img.getAttribute(ATTR)).toBeNull();

            // 2. Real 2000x1000 (2:1 landscape) photo finishes loading -> grid appears automatically at 600x300
            img.src = 'https://drscdn.500px.org/photo/1002/hd-2000.jpg';
            configureImageMetrics(img, {
                offsetWidth: 600,
                offsetHeight: 600,
                naturalWidth: 2000,
                naturalHeight: 1000,
                complete: true,
            });
            img.dispatchEvent(new Event('load'));

            const overlay = wrapper.querySelector<HTMLDivElement>(`.${CSS_OVERLAY_ROOT}`);
            expect(overlay).not.toBeNull();
            expect(overlay?.style.width).toBe('600px');
            expect(overlay?.style.height).toBe('300px');

            // 3. Lightbox Next arrow reuses same <img> for a 1000x2000 (1:2 portrait) photo -> re-fits to 300x600
            img.src = 'https://drscdn.500px.org/photo/1003/hd-portrait.jpg';
            configureImageMetrics(img, {
                offsetWidth: 600,
                offsetHeight: 600,
                naturalWidth: 1000,
                naturalHeight: 2000,
                complete: true,
            });
            img.dispatchEvent(new Event('load'));

            expect(overlay?.style.width).toBe('300px');
            expect(overlay?.style.height).toBe('600px');
        });

        it('supports <picture> / srcset images that keep a 1x1 data: URI in fallback img.src', () => {
            const picture = document.createElement('picture');
            const img = document.createElement('img');
            img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
            configureImageMetrics(img, {
                offsetWidth: 800,
                offsetHeight: 533,
                naturalWidth: 1600,
                naturalHeight: 1066,
                complete: true,
                currentSrc: 'https://drscdn.500px.org/photo/2048/v2',
            });
            picture.appendChild(img);
            document.body.appendChild(picture);

            expect(shouldInject(img)).toBe(true);
            img.dispatchEvent(new Event('load'));
            expect(picture.querySelector(`.${CSS_OVERLAY_ROOT}`)).not.toBeNull();
        });
    });
});
