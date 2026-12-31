import {
    ATTR,
    PENDING,
    getState,
    isVisibleInDOM,
    createImageOverlay,
    releaseParentStyles,
    syncAndRenderOverlay,
    observeMediaResize,
    registerHoverTarget,
    unregisterHoverTarget,
    onRenderAll,
    onNavigate,
    onInteraction,
    onMutation,
    initShared,
} from './shared';
import { MSG } from '../constants/messages';
import './video';

const UI_CHROME_TOKEN_RE =
    /\b(?:avatar|favicon|emoji|icons?|logos?|badges?|profile[-](?:pic|img|photo))\b/i;

const POST_LOAD_SETTLE_DELAYS = [100, 300, 700, 1400] as const;

interface InjectedEntry {
    img: HTMLImageElement;
    container: HTMLElement;
    overlayDiv: HTMLDivElement;
    resizeObserver?: ResizeObserver;
}

const injectedMap = new Map<HTMLImageElement, InjectedEntry>();
const contextMenuImages = new Set<HTMLImageElement>();

const pendingResizeMap = new WeakMap<HTMLImageElement, ResizeObserver>();
const pendingResizeTimeoutMap = new WeakMap<HTMLImageElement, ReturnType<typeof setTimeout>>();
const postLoadRafMap = new WeakMap<HTMLImageElement, number>();
const postLoadTimersMap = new WeakMap<HTMLImageElement, ReturnType<typeof setTimeout>[]>();

let intersectionObserver: IntersectionObserver | null = null;
let docListenersAttached = false;
let prevActiveState = false;

function getRenderedSize(img: HTMLImageElement): { width: number; height: number } {
    const rect =
        typeof img.getBoundingClientRect === 'function' ? img.getBoundingClientRect() : null;
    const width = img.offsetWidth || (rect ? rect.width : 0) || img.width;
    const height = img.offsetHeight || (rect ? rect.height : 0) || img.height;
    return { width, height };
}

export function isUiChromeImage(img: HTMLImageElement): boolean {
    const rawClassAndId = `${img.className || ''} ${img.id || ''}`.slice(0, 512);
    let srcPath = '';
    const rawSrc = img.currentSrc || img.src || '';
    if (rawSrc && !rawSrc.startsWith('data:')) {
        try {
            srcPath = new URL(rawSrc, window.location.href).pathname.slice(0, 512);
        } catch {
            srcPath = rawSrc.slice(0, 512);
        }
    }
    const normalized = `${rawClassAndId} ${srcPath}`
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .replace(/_/g, '-');
    return UI_CHROME_TOKEN_RE.test(normalized);
}

function resetPostLoadWatchers(img: HTMLImageElement) {
    const rafId = postLoadRafMap.get(img);
    if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
        postLoadRafMap.delete(img);
    }
    const timers = postLoadTimersMap.get(img);
    if (timers) {
        for (const id of timers) clearTimeout(id);
        postLoadTimersMap.delete(img);
    }
}

function clearPendingWatchers(img: HTMLImageElement) {
    const ro = pendingResizeMap.get(img);
    if (ro) {
        ro.disconnect();
        pendingResizeMap.delete(img);
    }
    const roTimer = pendingResizeTimeoutMap.get(img);
    if (roTimer !== undefined) {
        clearTimeout(roTimer);
        pendingResizeTimeoutMap.delete(img);
    }
    resetPostLoadWatchers(img);
    img.removeAttribute(PENDING);
}

function getIntersectionObserver(): IntersectionObserver | null {
    if (intersectionObserver || typeof IntersectionObserver === 'undefined') {
        return intersectionObserver;
    }
    intersectionObserver = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const img = entry.target as HTMLImageElement;
                    tryInjectOrDefer(img);
                    if (img.getAttribute(ATTR) === 'true') {
                        intersectionObserver?.unobserve(img);
                    }
                }
            }
        },
        { rootMargin: '300px' },
    );
    return intersectionObserver;
}

function renderOverlay(entry: InjectedEntry) {
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || (!settings.enabled && !contextMenuImages.has(entry.img))) {
        entry.overlayDiv.style.display = 'none';
        entry.resizeObserver?.disconnect();
        return;
    }
    entry.overlayDiv.style.display = '';
    entry.resizeObserver?.observe(entry.img);
    syncAndRenderOverlay(
        entry.img,
        entry.overlayDiv,
        entry.img.naturalWidth,
        entry.img.naturalHeight,
        settings,
    );
}

function renderAllOverlays() {
    const { settings, siteAllowed } = getState();
    const effectiveActive = siteAllowed && settings.enabled;
    const justActivated = effectiveActive && !prevActiveState;
    prevActiveState = effectiveActive;

    if (!siteAllowed) {
        injectedMap.forEach((_, img) => cleanupImage(img));
        return;
    }

    ensureDocumentImageListeners();

    if (!settings.enabled) {
        injectedMap.forEach((entry, img) => {
            if (contextMenuImages.has(img)) {
                renderOverlay(entry);
            } else {
                cleanupImage(img);
            }
        });
        return;
    }

    injectedMap.forEach((entry) => renderOverlay(entry));
    if (justActivated) rescanImages();
}

onRenderAll(renderAllOverlays);
onNavigate(rescanImages);
onInteraction(rescanImages);

export function rescanImages() {
    if (!getState().siteAllowed) return;
    ensureDocumentImageListeners();
    document.querySelectorAll<HTMLImageElement>(`img:not([${ATTR}])`).forEach((img) => {
        observeImage(img);
        tryInjectOrDefer(img);
    });
}

function cleanupImage(img: HTMLImageElement) {
    clearPendingWatchers(img);
    intersectionObserver?.unobserve(img);
    const entry = injectedMap.get(img);
    if (!entry) return;
    try {
        unregisterHoverTarget(img);
        entry.resizeObserver?.disconnect();
        entry.overlayDiv.textContent = '';
        entry.overlayDiv.remove();
        img.removeAttribute(ATTR);
        releaseParentStyles(entry.container);
    } catch {
        // Node may already be detached from DOM
    }
    injectedMap.delete(img);
    contextMenuImages.delete(img);
}

export function shouldInject(img: HTMLImageElement): boolean {
    if (img.getAttribute(ATTR) === 'true') return false;
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.enabled) return false;
    const minSize = settings.minImageSize;

    const { width, height } = getRenderedSize(img);
    if (width < minSize || height < minSize) return false;

    const style = window.getComputedStyle(img);
    if (!isVisibleInDOM(img, style)) return false;

    const hasBgImage = Boolean(style.backgroundImage && style.backgroundImage !== 'none');
    if (!hasBgImage) {
        if (!img.complete || img.naturalWidth < minSize || img.naturalHeight < minSize) {
            return false;
        }
    }

    const effectiveSrc = img.currentSrc || img.src || '';
    if (!hasBgImage && effectiveSrc.startsWith('data:') && effectiveSrc.length < 500) {
        return false;
    }
    if (img.getAttribute('role') === 'presentation') return false;

    const radius = parseFloat(style.borderRadius);
    if (radius >= Math.min(width, height) / 2) return false;

    if (isUiChromeImage(img)) return false;

    return true;
}

function injectGrid(img: HTMLImageElement, force = false) {
    const { siteAllowed } = getState();
    if (!siteAllowed) return;
    if (!force && !shouldInject(img)) return;
    if (img.getAttribute(ATTR) === 'true') return;

    const parent = img.parentElement;
    if (!parent) return;

    const overlayDiv = createImageOverlay(img);
    if (!overlayDiv) return;

    clearPendingWatchers(img);
    intersectionObserver?.unobserve(img);
    img.setAttribute(ATTR, 'true');
    registerHoverTarget(img, overlayDiv);

    const resizeObserver = observeMediaResize(img, overlayDiv, () => ({
        width: img.naturalWidth,
        height: img.naturalHeight,
    }));

    const entry: InjectedEntry = { img, container: parent, overlayDiv, resizeObserver };
    injectedMap.set(img, entry);
    renderOverlay(entry);
}

function watchImageResize(img: HTMLImageElement) {
    if (
        typeof ResizeObserver === 'undefined' ||
        pendingResizeMap.has(img) ||
        img.getAttribute(ATTR) === 'true'
    ) {
        return;
    }

    const ro = new ResizeObserver(() => {
        if (!img.isConnected || img.getAttribute(ATTR) === 'true') {
            clearPendingWatchers(img);
            return;
        }
        const { minImageSize } = getState().settings;
        const { width, height } = getRenderedSize(img);
        if (width >= minImageSize && height >= minImageSize) {
            ro.disconnect();
            pendingResizeMap.delete(img);
            const timer = pendingResizeTimeoutMap.get(img);
            if (timer !== undefined) {
                clearTimeout(timer);
                pendingResizeTimeoutMap.delete(img);
            }
            tryInjectOrDefer(img);
        }
    });

    pendingResizeMap.set(img, ro);
    ro.observe(img);
    pendingResizeTimeoutMap.set(
        img,
        setTimeout(() => {
            if (pendingResizeMap.get(img) === ro) {
                ro.disconnect();
                pendingResizeMap.delete(img);
            }
            pendingResizeTimeoutMap.delete(img);
        }, 15000),
    );
}

function schedulePostLoadSettle(img: HTMLImageElement) {
    if (img.getAttribute(ATTR) === 'true') return;
    if (postLoadRafMap.has(img) || postLoadTimersMap.has(img)) return;

    const attempt = (): boolean => {
        if (!img.isConnected || !getState().siteAllowed) {
            clearPendingWatchers(img);
            return true;
        }
        if (img.getAttribute(ATTR) === 'true') {
            clearPendingWatchers(img);
            return true;
        }
        if (shouldInject(img)) {
            injectGrid(img);
            return true;
        }
        return false;
    };

    const rafId = requestAnimationFrame(() => {
        postLoadRafMap.delete(img);
        attempt();
    });
    postLoadRafMap.set(img, rafId);

    const timers: ReturnType<typeof setTimeout>[] = [];
    POST_LOAD_SETTLE_DELAYS.forEach((delay, idx) => {
        const timer = setTimeout(() => {
            const done = attempt();
            if (!done && idx === POST_LOAD_SETTLE_DELAYS.length - 1) {
                postLoadTimersMap.delete(img);
            }
        }, delay);
        timers.push(timer);
    });
    postLoadTimersMap.set(img, timers);
}

export function tryInjectOrDefer(img: HTMLImageElement, fromLoadEvent = false) {
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.enabled) return;
    if (img.getAttribute(ATTR) === 'true') return;

    if (shouldInject(img)) {
        injectGrid(img);
        return;
    }

    if (img.getAttribute('role') === 'presentation' || isUiChromeImage(img)) {
        return;
    }

    const minSize = settings.minImageSize;
    const { width, height } = getRenderedSize(img);
    if (width < minSize || height < minSize) {
        watchImageResize(img);
    }

    const bitmapReady = img.complete && img.naturalWidth >= minSize && img.naturalHeight >= minSize;
    if (fromLoadEvent || bitmapReady) {
        schedulePostLoadSettle(img);
    }
}

export function handleImageLoadTarget(img: HTMLImageElement) {
    const { siteAllowed } = getState();
    if (!siteAllowed) return;

    const existing = injectedMap.get(img);
    if (existing) {
        renderOverlay(existing);
        requestAnimationFrame(() => {
            if (injectedMap.has(img)) renderOverlay(existing);
        });
        return;
    }

    resetPostLoadWatchers(img);
    tryInjectOrDefer(img, true);
}

function handleDocumentLoad(e: Event) {
    if (e.target instanceof HTMLImageElement) {
        handleImageLoadTarget(e.target);
    }
}

function handleTransitionOrAnimationEnd(e: Event) {
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.enabled) return;

    if (
        typeof TransitionEvent !== 'undefined' &&
        e instanceof TransitionEvent &&
        e.propertyName !== 'opacity' &&
        e.propertyName !== 'visibility' &&
        e.propertyName !== 'transform'
    ) {
        return;
    }

    const target = e.target;
    if (target instanceof HTMLImageElement) {
        if (target.getAttribute(ATTR) !== 'true') {
            tryInjectOrDefer(target);
        }
        return;
    }

    if (
        target instanceof HTMLElement &&
        target !== document.body &&
        target !== document.documentElement
    ) {
        target
            .querySelectorAll<HTMLImageElement>(`img:not([${ATTR}])`)
            .forEach((img) => tryInjectOrDefer(img));
    }
}

export function ensureDocumentImageListeners() {
    if (docListenersAttached) return;
    docListenersAttached = true;
    document.addEventListener('load', handleDocumentLoad, true);
    document.addEventListener('transitionend', handleTransitionOrAnimationEnd, {
        capture: true,
        passive: true,
    });
    document.addEventListener('animationend', handleTransitionOrAnimationEnd, {
        capture: true,
        passive: true,
    });
}

function observeImage(img: HTMLImageElement) {
    if (img.getAttribute(ATTR) === 'true') return;
    const io = getIntersectionObserver();
    if (io) {
        io.observe(img);
        if (img.complete) tryInjectOrDefer(img);
    } else {
        tryInjectOrDefer(img);
    }
}

onMutation((mutations) => {
    for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
            const target = mutation.target;
            if (target instanceof HTMLImageElement) {
                const existing = injectedMap.get(target);
                if (existing) {
                    if (mutation.attributeName === 'src' || mutation.attributeName === 'srcset') {
                        renderOverlay(existing);
                    }
                    continue;
                }
                tryInjectOrDefer(target);
                continue;
            }

            if (
                typeof HTMLSourceElement !== 'undefined' &&
                target instanceof HTMLSourceElement &&
                target.parentElement?.tagName === 'PICTURE'
            ) {
                const img = target.parentElement.querySelector('img');
                if (img) {
                    const existing = injectedMap.get(img);
                    if (existing) renderOverlay(existing);
                    else tryInjectOrDefer(img);
                }
            }
            continue;
        }

        for (const node of mutation.addedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            const el = node as Element;
            if (el.tagName === 'IMG') {
                observeImage(el as HTMLImageElement);
            }
            el.querySelectorAll<HTMLImageElement>('img').forEach(observeImage);
        }

        for (const node of mutation.removedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            const el = node as Element;
            el.querySelectorAll<HTMLImageElement>(`img[${ATTR}]`).forEach(cleanupImage);
            if (el.tagName === 'IMG') {
                const img = el as HTMLImageElement;
                if (img.getAttribute(ATTR) === 'true') cleanupImage(img);
                else clearPendingWatchers(img);
            }
        }
    }
});

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message: { type?: string; srcUrl?: string }, sender) => {
        if (sender.id !== chrome.runtime.id) return;
        if (message?.type !== MSG.TOGGLE_GRID || !message.srcUrl) return;
        if (!getState().siteAllowed) return;

        const images = document.querySelectorAll<HTMLImageElement>('img');
        let targetImg: HTMLImageElement | null = null;

        for (const img of images) {
            if (img.src === message.srcUrl || img.currentSrc === message.srcUrl) {
                targetImg = img;
                break;
            }
        }

        if (targetImg && targetImg.getAttribute('role') === 'presentation') {
            const parent = targetImg.parentElement;
            if (parent) {
                const sibling = Array.from(parent.querySelectorAll<HTMLImageElement>('img')).find(
                    (img) => img !== targetImg && img.getAttribute('role') !== 'presentation',
                );
                if (sibling) targetImg = sibling;
            }
        }

        if (!targetImg) return;

        const entry = injectedMap.get(targetImg);
        if (entry) {
            cleanupImage(targetImg);
        } else {
            contextMenuImages.add(targetImg);
            injectGrid(targetImg, true);
        }
    });
}

export function resetInjectedImagesForTest() {
    Array.from(injectedMap.keys()).forEach(cleanupImage);
}

async function init() {
    const allowed = await initShared();
    const { settings } = getState();
    prevActiveState = allowed && settings.enabled;
    if (!allowed) return;

    ensureDocumentImageListeners();
    document.querySelectorAll<HTMLImageElement>('img').forEach(observeImage);
}

if (typeof chrome !== 'undefined' && chrome.storage?.sync) {
    void init();
}
