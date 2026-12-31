// Shared state, DOM layout calculations, parent style ref-counting, and message bus
// for image and video composition grid injection.

import { renderGrid } from './grids';
import {
    registerHoverTarget,
    setHoverDisplayMode,
    unregisterHoverTarget,
} from './hover-controller';
import { Settings, DEFAULT_SETTINGS } from '../types';
import { getSettings, onSettingsChanged } from '../utils/storage';
import { isHostAllowed } from '../utils/site-rules';
import { MSG, TabInfoResponse } from '../constants/messages';
import {
    ATTR,
    PENDING,
    CSS_OVERLAY_ROOT,
    PARENT_REFS_ATTR,
    PARENT_ORIG_POS_ATTR,
    PARENT_ORIG_ISO_ATTR,
} from '../constants/dom';

export { ATTR, PENDING, CSS_OVERLAY_ROOT, registerHoverTarget, unregisterHoverTarget };

// ─── Shared State ────────────────────────────────────────────────────────────
let currentSettings: Settings = { ...DEFAULT_SETTINGS };
let tabActive = true;
let siteAllowed = true;
let observerStarted = false;

export function getState() {
    return { settings: currentSettings, tabActive, siteAllowed };
}

// ─── DOM Helpers ─────────────────────────────────────────────────────────────
export function isVisibleInDOM(el: HTMLElement, style?: CSSStyleDeclaration): boolean {
    if (typeof el.checkVisibility === 'function') {
        return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    }
    const s = style || window.getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) !== 0;
}

function parsePositionAxis(token: string | undefined, freeSpace: number): number {
    if (!token) return freeSpace * 0.5;
    const normalized = token.trim().toLowerCase();
    if (normalized === 'left' || normalized === 'top') return 0;
    if (normalized === 'right' || normalized === 'bottom') return freeSpace;
    if (normalized === 'center') return freeSpace * 0.5;
    if (normalized.endsWith('%')) {
        const pct = parseFloat(normalized);
        return Number.isFinite(pct) ? freeSpace * (pct / 100) : freeSpace * 0.5;
    }
    if (normalized.endsWith('px')) {
        const px = parseFloat(normalized);
        return Number.isFinite(px) ? px : freeSpace * 0.5;
    }
    return freeSpace * 0.5;
}

/**
 * Calculates the visible rendered bounds of a replaced element (`<img>` or `<video>`),
 * respecting `object-fit` (`fill`, `contain`, `cover`, `scale-down`, `none`) and `object-position`.
 * Clamps overflowing bitmaps (`cover` / `none`) to the element's visible box so grid lines never bleed out.
 */
export function calcObjectFitBounds(
    el: HTMLElement,
    natW: number,
    natH: number,
): { left: number; top: number; width: number; height: number } {
    const elW = el.offsetWidth;
    const elH = el.offsetHeight;

    if (!natW || !natH || !elW || !elH) {
        return { left: el.offsetLeft, top: el.offsetTop, width: elW, height: elH };
    }

    const style = window.getComputedStyle(el);
    const rawFit = style.objectFit || 'fill';
    const effectiveFit =
        rawFit === 'scale-down' ? (natW > elW || natH > elH ? 'contain' : 'none') : rawFit;

    // Under `cover` or `fill`, the visible content fills 100% of the element box (excess is clipped).
    if (effectiveFit === 'fill' || effectiveFit === 'cover') {
        return { left: el.offsetLeft, top: el.offsetTop, width: elW, height: elH };
    }

    let renderW = elW;
    let renderH = elH;

    if (effectiveFit === 'contain') {
        const natRatio = natW / natH;
        const elRatio = elW / elH;
        if (natRatio > elRatio) {
            renderW = elW;
            renderH = elW / natRatio;
        } else {
            renderH = elH;
            renderW = elH * natRatio;
        }
    } else if (effectiveFit === 'none') {
        renderW = natW;
        renderH = natH;
    }

    const posTokens = (style.objectPosition || '50% 50%').trim().split(/\s+/);
    const offsetX = parsePositionAxis(posTokens[0], elW - renderW);
    const offsetY = parsePositionAxis(posTokens[1] ?? posTokens[0], elH - renderH);

    // Intersect rendered bitmap rect with element clipping box [0..elW] x [0..elH]
    const visLeft = Math.max(0, offsetX);
    const visTop = Math.max(0, offsetY);
    const visRight = Math.min(elW, offsetX + renderW);
    const visBottom = Math.min(elH, offsetY + renderH);

    const width = Math.max(0, visRight - visLeft);
    const height = Math.max(0, visBottom - visTop);

    return {
        left: el.offsetLeft + visLeft,
        top: el.offsetTop + visTop,
        width,
        height,
    };
}

// ─── Overlay Rendering & Position Sync ───────────────────────────────────────
export function renderGridElement(
    container: HTMLElement,
    settings: Settings,
    width?: number,
    height?: number,
) {
    renderGrid(container, settings, width, height);
}

export function syncOverlayPosition(
    el: HTMLElement,
    overlayDiv: HTMLDivElement,
    natW: number,
    natH: number,
): boolean {
    const bounds = calcObjectFitBounds(el, natW, natH);
    if (bounds.width <= 0 || bounds.height <= 0) return false;

    const prevW = parseFloat(overlayDiv.dataset.cgW || '0');
    const prevH = parseFloat(overlayDiv.dataset.cgH || '0');
    const sizeChanged = Math.abs(bounds.width - prevW) > 1 || Math.abs(bounds.height - prevH) > 1;

    overlayDiv.style.left = `${bounds.left}px`;
    overlayDiv.style.top = `${bounds.top}px`;
    overlayDiv.style.width = `${bounds.width}px`;
    overlayDiv.style.height = `${bounds.height}px`;
    overlayDiv.dataset.cgW = String(bounds.width);
    overlayDiv.dataset.cgH = String(bounds.height);

    return sizeChanged;
}

export function syncAndRenderOverlay(
    el: HTMLElement,
    overlayDiv: HTMLDivElement,
    natW: number,
    natH: number,
    settings: Settings,
): void {
    syncOverlayPosition(el, overlayDiv, natW, natH);
    const w = parseFloat(overlayDiv.dataset.cgW || '0') || el.offsetWidth;
    const h = parseFloat(overlayDiv.dataset.cgH || '0') || el.offsetHeight;
    renderGridElement(overlayDiv, settings, w, h);
}

export function observeMediaResize(
    el: HTMLElement,
    overlayDiv: HTMLDivElement,
    getNaturalSize: () => { width: number; height: number },
): ResizeObserver {
    let rafId = 0;
    const resizeObserver = new ResizeObserver(() => {
        if (!el.isConnected) {
            resizeObserver.disconnect();
            return;
        }
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
            const nat = getNaturalSize();
            const sizeChanged = syncOverlayPosition(el, overlayDiv, nat.width, nat.height);
            if (sizeChanged) {
                const w = parseFloat(overlayDiv.dataset.cgW || '0') || el.offsetWidth;
                const h = parseFloat(overlayDiv.dataset.cgH || '0') || el.offsetHeight;
                renderGridElement(overlayDiv, currentSettings, w, h);
            }
        });
    });
    resizeObserver.observe(el);
    return resizeObserver;
}

// ─── Reference-Counted Parent Inline Style Management ────────────────────────
export function acquireParentStyles(
    parent: HTMLElement,
    modifyPosition: boolean,
    modifyIsolation: boolean,
): void {
    const currentRefs = parseInt(parent.getAttribute(PARENT_REFS_ATTR) || '0', 10) || 0;
    if (currentRefs === 0) {
        parent.setAttribute(PARENT_ORIG_POS_ATTR, parent.style.position || '');
        parent.setAttribute(PARENT_ORIG_ISO_ATTR, parent.style.isolation || '');
    }

    const computedPos = window.getComputedStyle(parent).position;
    if (modifyPosition && (computedPos === 'static' || computedPos === '')) {
        parent.style.position = 'relative';
    }
    if (modifyIsolation) {
        parent.style.isolation = 'isolate';
    }

    parent.setAttribute(PARENT_REFS_ATTR, String(currentRefs + 1));
}

export function releaseParentStyles(parent: HTMLElement): void {
    const currentRefs = parseInt(parent.getAttribute(PARENT_REFS_ATTR) || '0', 10) || 0;
    if (currentRefs <= 1) {
        const origPos = parent.getAttribute(PARENT_ORIG_POS_ATTR);
        const origIso = parent.getAttribute(PARENT_ORIG_ISO_ATTR);
        if (origPos !== null) parent.style.position = origPos;
        if (origIso !== null) parent.style.isolation = origIso;
        parent.removeAttribute(PARENT_REFS_ATTR);
        parent.removeAttribute(PARENT_ORIG_POS_ATTR);
        parent.removeAttribute(PARENT_ORIG_ISO_ATTR);
        return;
    }
    parent.setAttribute(PARENT_REFS_ATTR, String(currentRefs - 1));
}

// ─── Overlay Injection Helpers ───────────────────────────────────────────────
function createBaseOverlay(
    el: HTMLElement,
): { parent: HTMLElement; overlayDiv: HTMLDivElement } | null {
    const parent = el.parentElement;
    if (!parent) return null;

    if (el.nextElementSibling?.classList.contains(CSS_OVERLAY_ROOT)) return null;

    const overlayDiv = document.createElement('div');
    overlayDiv.className = CSS_OVERLAY_ROOT;
    el.insertAdjacentElement('afterend', overlayDiv);

    return { parent, overlayDiv };
}

export function createImageOverlay(el: HTMLElement): HTMLDivElement | null {
    const result = createBaseOverlay(el);
    if (!result) return null;

    acquireParentStyles(result.parent, true, true);
    return result.overlayDiv;
}

export function createVideoOverlay(el: HTMLElement): HTMLDivElement | null {
    const result = createBaseOverlay(el);
    if (!result) return null;

    const elPosition = window.getComputedStyle(el).position;
    // For absolute/fixed videos (e.g. short-form video feeds), avoid modifying parent position
    const shouldModifyParentPos = elPosition !== 'absolute' && elPosition !== 'fixed';
    acquireParentStyles(result.parent, shouldModifyParentPos, false);

    return result.overlayDiv;
}

// ─── Centralized Event System ────────────────────────────────────────────────
type Callback = () => void;
type MutationCb = (mutations: MutationRecord[]) => void;
const renderCallbacks: Callback[] = [];
const navigateCallbacks: Callback[] = [];
const interactionCallbacks: Callback[] = [];
const mutationCallbacks: MutationCb[] = [];

export function onRenderAll(callback: Callback) {
    renderCallbacks.push(callback);
}

export function onNavigate(callback: Callback) {
    navigateCallbacks.push(callback);
}

export function onInteraction(callback: Callback) {
    interactionCallbacks.push(callback);
}

export function onMutation(callback: MutationCb) {
    mutationCallbacks.push(callback);
}

function renderAll() {
    setHoverDisplayMode(siteAllowed ? currentSettings.displayMode : 'always');
    renderCallbacks.forEach((cb) => cb());
}

// ─── User Interaction Detection ──────────────────────────────────────────────
let interactionPending = false;
const handleInteraction = () => {
    if (!siteAllowed || interactionPending) return;
    interactionPending = true;
    setTimeout(() => {
        interactionPending = false;
        if (siteAllowed) {
            interactionCallbacks.forEach((cb) => cb());
        }
    }, 500);
};
window.addEventListener('scroll', handleInteraction, { passive: true });
window.addEventListener('click', handleInteraction, { passive: true });
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        tabActive = true;
        if (siteAllowed) {
            interactionCallbacks.forEach((cb) => cb());
        }
    }
});

// ─── Cross-World SPA Navigation Detection ────────────────────────────────────
// Content scripts execute in the Isolated World, so patching history.pushState cannot see
// Main-World SPA transitions. Instead we combine the browser Navigation API, popstate/hashchange,
// and MSG.URL_CHANGED notifications from the background service worker.
let lastUrl = location.href;
let navTimers: ReturnType<typeof setTimeout>[] = [];

function clearNavTimers() {
    for (const id of navTimers) clearTimeout(id);
    navTimers = [];
}

function triggerNavigationCheck(force = false) {
    const currentHref = location.href;
    if (!force && currentHref === lastUrl) return;
    lastUrl = currentHref;
    reportHostToBackground();
    if (!siteAllowed) return;

    clearNavTimers();
    for (const delay of [60, 350, 1000]) {
        navTimers.push(
            setTimeout(() => {
                if (siteAllowed) {
                    navigateCallbacks.forEach((cb) => cb());
                }
            }, delay),
        );
    }
}

interface NavigationApiTarget {
    addEventListener?: (type: string, listener: () => void) => void;
}

const navApi = (window as unknown as { navigation?: NavigationApiTarget }).navigation;
if (navApi && typeof navApi.addEventListener === 'function') {
    // 'currententrychange' and 'navigatesuccess' fire AFTER location.href commits
    navApi.addEventListener('currententrychange', () => triggerNavigationCheck());
    navApi.addEventListener('navigatesuccess', () => triggerNavigationCheck());
    navApi.addEventListener('navigate', () => {
        setTimeout(() => triggerNavigationCheck(), 0);
    });
}
window.addEventListener('popstate', () => triggerNavigationCheck());
window.addEventListener('hashchange', () => triggerNavigationCheck());

function reportHostToBackground() {
    try {
        chrome.runtime
            .sendMessage({
                type: MSG.SYNC_HOST,
                hostname: window.location.hostname,
            })
            .catch(() => {});
    } catch {
        // Extension context may have been invalidated on update
    }
}

function ensureMutationObserver() {
    if (observerStarted || !document.body) return;
    observerStarted = true;
    const mutationObserver = new MutationObserver((mutations) => {
        if (!siteAllowed) return;
        mutationCallbacks.forEach((cb) => cb(mutations));
    });
    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
            'src',
            'srcset',
            'data-src',
            'data-lazy-src',
            'data-original',
            'class',
            'style',
            'poster',
        ],
    });
}

// ─── Initialization ──────────────────────────────────────────────────────────
let resolveReady: (allowed: boolean) => void;
export const ready = new Promise<boolean>((r) => {
    resolveReady = r;
});

export async function initShared(): Promise<boolean> {
    currentSettings = await getSettings();
    const currentHost = window.location.hostname;
    siteAllowed = isHostAllowed(currentHost, currentSettings);

    reportHostToBackground();
    setHoverDisplayMode(siteAllowed ? currentSettings.displayMode : 'always');

    // Register settings listener BEFORE checking siteAllowed so live unblocking works without F5
    let settingsTimer: ReturnType<typeof setTimeout>;
    onSettingsChanged((newSettings) => {
        clearTimeout(settingsTimer);
        settingsTimer = setTimeout(() => {
            currentSettings = newSettings;
            siteAllowed = isHostAllowed(window.location.hostname, currentSettings);
            if (siteAllowed) {
                ensureMutationObserver();
            }
            renderAll();
        }, 80);
    });

    // Register message listener BEFORE checking siteAllowed so Popup always receives hostname
    chrome.runtime.onMessage.addListener(
        (
            message: { type?: string },
            sender,
            sendResponse: (response?: TabInfoResponse) => void,
        ) => {
            if (sender.id !== chrome.runtime.id) return;

            if (message?.type === MSG.GET_TAB_INFO) {
                sendResponse({
                    hostname: window.location.hostname,
                    protocol: window.location.protocol,
                });
                return;
            }

            if (message?.type === MSG.TAB_ACTIVATED) {
                tabActive = true;
                reportHostToBackground();
                if (siteAllowed) {
                    interactionCallbacks.forEach((cb) => cb());
                }
                return;
            }
            if (message?.type === MSG.TAB_DEACTIVATED) {
                tabActive = false;
                return;
            }
            if (message?.type === MSG.URL_CHANGED) {
                triggerNavigationCheck(true);
                return;
            }

            if (!siteAllowed) return;

            if (message?.type === MSG.TOGGLE_GRID_ALL) {
                currentSettings.enabled = !currentSettings.enabled;
                renderAll();
                chrome.storage.sync.set({ enabled: currentSettings.enabled });
                return;
            }
            if (message?.type === MSG.TOGGLE_LINE_STYLE) {
                currentSettings.lineStyle =
                    currentSettings.lineStyle === 'solid' ? 'dashed' : 'solid';
                renderAll();
                chrome.storage.sync.set({ lineStyle: currentSettings.lineStyle });
                return;
            }
            if (message?.type === MSG.TOGGLE_VIDEO) {
                currentSettings.videoEnabled = !currentSettings.videoEnabled;
                renderAll();
                chrome.storage.sync.set({ videoEnabled: currentSettings.videoEnabled });
                return;
            }
            if (message?.type === MSG.TOGGLE_COLOR) {
                const { toggleColorA, toggleColorB } = currentSettings;
                const newColor =
                    currentSettings.lineColor === toggleColorA ? toggleColorB : toggleColorA;
                currentSettings.lineColor = newColor;
                currentSettings.dotColor = newColor;
                renderAll();
                chrome.storage.sync.set({ lineColor: newColor, dotColor: newColor });
            }
        },
    );

    if (siteAllowed) {
        ensureMutationObserver();
    }

    resolveReady(true);
    return siteAllowed;
}
