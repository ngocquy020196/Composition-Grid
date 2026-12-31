// Delegated Hover-Only & Alt+Hover controller.
// Attaches document-level listeners only when displayMode !== 'always' (zero cost in default mode).
// Uses document.elementsFromPoint() with DOM fallback to pierce transparent link/card wrappers
// commonly placed over photos on Unsplash, Instagram, Pinterest, and Behance.

import type { DisplayMode } from '../types';
import { ATTR, CSS_HOVER_VISIBLE } from '../constants/dom';

const CSS_DOC_HOVER_MODE = 'cg-mode-hover';

const mediaOverlayMap = new WeakMap<HTMLElement, HTMLDivElement>();
let currentMode: DisplayMode = 'always';
let listenersAttached = false;
let activeMedia: HTMLElement | null = null;
let activeOverlay: HTMLDivElement | null = null;
let altPressed = false;
let lastPointer: { x: number; y: number; target: EventTarget | null } | null = null;
let pointerRaf = 0;

export function registerHoverTarget(mediaEl: HTMLElement, overlayDiv: HTMLDivElement): void {
    mediaOverlayMap.set(mediaEl, overlayDiv);
    if (activeMedia === mediaEl) {
        activeOverlay = overlayDiv;
        syncActiveVisibility();
    }
}

export function unregisterHoverTarget(mediaEl: HTMLElement): void {
    const existing = mediaOverlayMap.get(mediaEl);
    existing?.classList.remove(CSS_HOVER_VISIBLE);
    mediaOverlayMap.delete(mediaEl);
    if (activeMedia === mediaEl) {
        activeMedia = null;
        activeOverlay = null;
    }
}

function resolveMediaAtPoint(
    clientX: number,
    clientY: number,
    fallbackTarget: EventTarget | null,
): HTMLElement | null {
    if (
        typeof document.elementsFromPoint === 'function' &&
        Number.isFinite(clientX) &&
        Number.isFinite(clientY)
    ) {
        const stack = document.elementsFromPoint(clientX, clientY);
        for (const el of stack) {
            if (el instanceof HTMLElement && mediaOverlayMap.has(el)) {
                return el;
            }
        }
    }

    if (fallbackTarget instanceof HTMLElement) {
        if (mediaOverlayMap.has(fallbackTarget)) {
            return fallbackTarget;
        }
        const directMatch = fallbackTarget.closest<HTMLElement>(`[${ATTR}="true"]`);
        if (directMatch && mediaOverlayMap.has(directMatch)) {
            return directMatch;
        }
        const siblingOrChild = fallbackTarget.parentElement?.querySelector<HTMLElement>(
            `[${ATTR}="true"]`,
        );
        if (siblingOrChild && mediaOverlayMap.has(siblingOrChild)) {
            return siblingOrChild;
        }
    }

    return null;
}

function syncActiveVisibility(): void {
    if (!activeOverlay) return;
    const shouldShow = currentMode === 'hover' || (currentMode === 'altHover' && altPressed);
    activeOverlay.classList.toggle(CSS_HOVER_VISIBLE, shouldShow);
}

function setHoveredMedia(nextMedia: HTMLElement | null): void {
    if (activeMedia === nextMedia) {
        syncActiveVisibility();
        return;
    }
    activeOverlay?.classList.remove(CSS_HOVER_VISIBLE);
    activeMedia = nextMedia;
    activeOverlay = nextMedia ? (mediaOverlayMap.get(nextMedia) ?? null) : null;
    syncActiveVisibility();
}

function evaluatePointer(
    clientX: number,
    clientY: number,
    target: EventTarget | null,
    eventAltKey?: boolean,
): void {
    if (typeof eventAltKey === 'boolean') {
        altPressed = eventAltKey;
    }
    lastPointer = { x: clientX, y: clientY, target };
    const found = resolveMediaAtPoint(clientX, clientY, target);
    setHoveredMedia(found);
}

function handlePointerMove(e: PointerEvent | MouseEvent): void {
    const { clientX, clientY, target, altKey } = e;
    lastPointer = { x: clientX, y: clientY, target };
    altPressed = altKey;
    if (pointerRaf) return;
    pointerRaf = requestAnimationFrame(() => {
        pointerRaf = 0;
        if (!lastPointer) return;
        evaluatePointer(lastPointer.x, lastPointer.y, lastPointer.target);
    });
}

function handlePointerOver(e: PointerEvent | MouseEvent): void {
    evaluatePointer(e.clientX, e.clientY, e.target, e.altKey);
}

function handleDocumentLeave(): void {
    lastPointer = null;
    setHoveredMedia(null);
}

function handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Alt' || e.altKey) {
        if (!altPressed) {
            altPressed = true;
            if (lastPointer) {
                evaluatePointer(lastPointer.x, lastPointer.y, lastPointer.target, true);
            } else {
                syncActiveVisibility();
            }
        }
    }
}

function handleKeyUp(e: KeyboardEvent): void {
    if (e.key === 'Alt' || !e.altKey) {
        if (altPressed) {
            altPressed = false;
            syncActiveVisibility();
        }
    }
}

function handleWindowBlur(): void {
    altPressed = false;
    syncActiveVisibility();
}

function attachListeners(): void {
    if (listenersAttached) return;
    listenersAttached = true;
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleDocumentLeave, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });
    window.addEventListener('keyup', handleKeyUp, { passive: true });
    window.addEventListener('blur', handleWindowBlur, { passive: true });
}

function detachListeners(): void {
    if (!listenersAttached) return;
    listenersAttached = false;
    if (pointerRaf) {
        cancelAnimationFrame(pointerRaf);
        pointerRaf = 0;
    }
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerover', handlePointerOver);
    document.documentElement.removeEventListener('mouseleave', handleDocumentLeave);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleWindowBlur);
}

export function setHoverDisplayMode(mode: DisplayMode): void {
    currentMode = mode;
    if (mode === 'always') {
        detachListeners();
        document.documentElement.classList.remove(CSS_DOC_HOVER_MODE);
        activeOverlay?.classList.remove(CSS_HOVER_VISIBLE);
        activeMedia = null;
        activeOverlay = null;
        lastPointer = null;
        altPressed = false;
        return;
    }

    document.documentElement.classList.add(CSS_DOC_HOVER_MODE);
    attachListeners();
    syncActiveVisibility();
}
