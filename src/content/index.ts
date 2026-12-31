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

const SKIP_PATTERNS = /avatar|icon|thumb|logo|badge|emoji|profile[-_]?(?:pic|img|photo)|favicon/i;

interface InjectedEntry {
    img: HTMLImageElement;
    container: HTMLElement;
    overlayDiv: HTMLDivElement;
    resizeObserver?: ResizeObserver;
}

const injectedMap = new Map<HTMLImageElement, InjectedEntry>();
const contextMenuImages = new Set<HTMLImageElement>();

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

let prevActiveState = false;

function renderAllOverlays() {
    const { settings, siteAllowed } = getState();
    const effectiveActive = siteAllowed && settings.enabled;
    const justActivated = effectiveActive && !prevActiveState;
    prevActiveState = effectiveActive;

    if (!siteAllowed) {
        injectedMap.forEach((_, img) => cleanupImage(img));
        return;
    }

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

function rescanImages() {
    if (!getState().siteAllowed) return;
    document
        .querySelectorAll<HTMLImageElement>(`img:not([${ATTR}]):not([${PENDING}])`)
        .forEach(tryInjectOrDefer);
}

function cleanupImage(img: HTMLImageElement) {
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

function shouldInject(img: HTMLImageElement): boolean {
    if (img.getAttribute(ATTR) === 'true') return false;
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.enabled) return false;
    const minSize = settings.minImageSize;

    if (img.width < minSize || img.height < minSize) return false;

    const style = window.getComputedStyle(img);
    if (!isVisibleInDOM(img, style)) return false;

    const hasBgImage = style.backgroundImage !== 'none';
    if (!hasBgImage) {
        if (img.naturalWidth > 0 && img.naturalWidth < minSize) return false;
        if (img.naturalHeight > 0 && img.naturalHeight < minSize) return false;
    }

    const src = img.src || '';
    if (src.startsWith('data:') && src.length < 500) return false;
    if (img.getAttribute('role') === 'presentation') return false;

    const radius = parseFloat(style.borderRadius);
    if (radius >= Math.min(img.width, img.height) / 2) return false;

    const textToCheck = `${img.className} ${img.alt} ${src}`;
    if (SKIP_PATTERNS.test(textToCheck)) return false;

    return true;
}

function injectGrid(img: HTMLImageElement, force = false) {
    const { tabActive, siteAllowed } = getState();
    if (!tabActive || !siteAllowed) return;
    if (!force && !shouldInject(img)) return;
    if (img.getAttribute(ATTR) === 'true') return;

    const parent = img.parentElement;
    if (!parent) return;

    const overlayDiv = createImageOverlay(img);
    if (!overlayDiv) return;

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

function tryInjectOrDefer(img: HTMLImageElement) {
    if (!getState().siteAllowed) return;
    if (img.getAttribute(ATTR) === 'true' || img.getAttribute(PENDING) === 'true') return;
    if (shouldInject(img)) {
        injectGrid(img);
        return;
    }

    if (!img.complete) {
        img.setAttribute(PENDING, 'true');
        img.addEventListener(
            'load',
            () => {
                img.removeAttribute(PENDING);
                if (shouldInject(img)) injectGrid(img);
            },
            { once: true },
        );
        return;
    }

    const { settings } = getState();
    const minSize = settings.minImageSize;
    if (img.width < minSize || img.height < minSize) {
        img.setAttribute(PENDING, 'true');
        const ro = new ResizeObserver(() => {
            if (img.width >= minSize && img.height >= minSize) {
                ro.disconnect();
                img.removeAttribute(PENDING);
                if (shouldInject(img)) injectGrid(img);
            }
        });
        ro.observe(img);
        setTimeout(() => {
            ro.disconnect();
            img.removeAttribute(PENDING);
        }, 10000);
    }
}

const intersectionObserver = new IntersectionObserver(
    (entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                const img = entry.target as HTMLImageElement;
                tryInjectOrDefer(img);
                if (img.getAttribute(ATTR) === 'true' || img.getAttribute(PENDING) === 'true') {
                    intersectionObserver.unobserve(img);
                }
            }
        }
    },
    { rootMargin: '200px' },
);

function observeImage(img: HTMLImageElement) {
    if (img.getAttribute(ATTR) === 'true') return;
    intersectionObserver.observe(img);
}

onMutation((mutations) => {
    for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
            const target = mutation.target;
            if (!(target instanceof HTMLImageElement)) continue;
            if (target.getAttribute(ATTR) === 'true' || target.getAttribute(PENDING) === 'true') {
                continue;
            }
            tryInjectOrDefer(target);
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
            if (el.tagName === 'IMG' && el.getAttribute(ATTR) === 'true') {
                cleanupImage(el as HTMLImageElement);
            }
        }
    }
});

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

async function init() {
    const allowed = await initShared();
    const { settings } = getState();
    prevActiveState = allowed && settings.enabled;
    if (!allowed) return;

    document.querySelectorAll<HTMLImageElement>('img').forEach(observeImage);
}

void init();
