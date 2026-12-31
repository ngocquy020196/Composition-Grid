// Self-contained module for <video> composition grid overlay.

import {
    ATTR,
    PENDING,
    getState,
    isVisibleInDOM,
    createVideoOverlay,
    releaseParentStyles,
    syncAndRenderOverlay,
    observeMediaResize,
    registerHoverTarget,
    unregisterHoverTarget,
    onRenderAll,
    onNavigate,
    onInteraction,
    onMutation,
    ready,
} from './shared';

interface VideoEntry {
    video: HTMLVideoElement;
    container: HTMLElement;
    overlayDiv: HTMLDivElement;
    resizeObserver?: ResizeObserver;
}

const videoMap = new Map<HTMLVideoElement, VideoEntry>();

function renderOverlay(entry: VideoEntry) {
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.videoEnabled) {
        entry.overlayDiv.style.display = 'none';
        entry.resizeObserver?.disconnect();
        return;
    }
    entry.overlayDiv.style.display = '';
    entry.resizeObserver?.observe(entry.video);
    syncAndRenderOverlay(
        entry.video,
        entry.overlayDiv,
        entry.video.videoWidth,
        entry.video.videoHeight,
        settings,
    );
}

function renderAllOverlays() {
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.videoEnabled) {
        videoMap.forEach((_, video) => cleanupVideo(video));
        return;
    }
    if (videoMap.size === 0) {
        document
            .querySelectorAll<HTMLVideoElement>(`video:not([${ATTR}]):not([${PENDING}])`)
            .forEach(tryInjectOrDefer);
        return;
    }
    videoMap.forEach((entry) => renderOverlay(entry));
}

onRenderAll(renderAllOverlays);
onNavigate(scheduleRescan);
onInteraction(scheduleRescan);

function cleanupVideo(video: HTMLVideoElement) {
    const entry = videoMap.get(video);
    if (!entry) return;
    try {
        unregisterHoverTarget(video);
        entry.resizeObserver?.disconnect();
        entry.overlayDiv.textContent = '';
        entry.overlayDiv.remove();
        video.removeAttribute(ATTR);
        releaseParentStyles(entry.container);
    } catch {
        // Node may already be detached from DOM
    }
    videoMap.delete(video);
}

function shouldInject(video: HTMLVideoElement): boolean {
    if (video.getAttribute(ATTR) === 'true') return false;
    const { settings, siteAllowed } = getState();
    if (!siteAllowed || !settings.videoEnabled) return false;
    const minSize = settings.minImageSize;

    if (video.offsetWidth < minSize || video.offsetHeight < minSize) return false;
    if (!isVisibleInDOM(video)) return false;

    return true;
}

function injectGrid(video: HTMLVideoElement) {
    const { siteAllowed } = getState();
    if (!siteAllowed) return;
    if (!shouldInject(video)) return;

    const parent = video.parentElement;
    if (!parent) return;

    const overlayDiv = createVideoOverlay(video);
    if (!overlayDiv) return;

    video.setAttribute(ATTR, 'true');
    registerHoverTarget(video, overlayDiv);

    const resizeObserver = observeMediaResize(video, overlayDiv, () => ({
        width: video.videoWidth,
        height: video.videoHeight,
    }));

    const entry: VideoEntry = { video, container: parent, overlayDiv, resizeObserver };
    videoMap.set(video, entry);
    renderOverlay(entry);
}

function tryInjectOrDefer(video: HTMLVideoElement) {
    if (!getState().siteAllowed) return;
    if (video.getAttribute(ATTR) === 'true' || video.getAttribute(PENDING) === 'true') return;

    if (shouldInject(video)) {
        injectGrid(video);
        return;
    }

    video.setAttribute(PENDING, 'true');

    if (video.readyState < 1) {
        video.addEventListener(
            'loadedmetadata',
            () => {
                if (video.getAttribute(ATTR) === 'true') return;
                video.removeAttribute(PENDING);
                if (shouldInject(video)) injectGrid(video);
            },
            { once: true },
        );
    }

    const { settings } = getState();
    const minSize = settings.minImageSize;
    const ro = new ResizeObserver(() => {
        if (video.getAttribute(ATTR) === 'true') {
            ro.disconnect();
            return;
        }
        if (video.offsetWidth >= minSize && video.offsetHeight >= minSize) {
            ro.disconnect();
            video.removeAttribute(PENDING);
            if (shouldInject(video)) injectGrid(video);
        }
    });
    ro.observe(video);
    setTimeout(() => {
        ro.disconnect();
        video.removeAttribute(PENDING);
    }, 10000);
}

let rescanTimer: ReturnType<typeof setTimeout>;
function scheduleRescan() {
    if (!getState().siteAllowed) return;
    clearTimeout(rescanTimer);
    rescanTimer = setTimeout(() => {
        if (!getState().siteAllowed) return;
        document
            .querySelectorAll<HTMLVideoElement>(`video:not([${ATTR}]):not([${PENDING}])`)
            .forEach(tryInjectOrDefer);
    }, 300);
}

let intersectionObserver: IntersectionObserver | null = null;

function getVideoIntersectionObserver(): IntersectionObserver | null {
    if (intersectionObserver || typeof IntersectionObserver === 'undefined') {
        return intersectionObserver;
    }
    intersectionObserver = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const video = entry.target as HTMLVideoElement;
                    tryInjectOrDefer(video);
                    if (video.getAttribute(ATTR) === 'true') {
                        intersectionObserver?.unobserve(video);
                    }
                }
            }
        },
        { rootMargin: '200px' },
    );
    return intersectionObserver;
}

function observeVideo(video: HTMLVideoElement) {
    if (video.getAttribute(ATTR) === 'true') return;
    const io = getVideoIntersectionObserver();
    if (io) {
        io.observe(video);
    } else {
        tryInjectOrDefer(video);
    }
}

onMutation((mutations) => {
    let hasChildChanges = false;

    for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
            const target = mutation.target;
            if (!(target instanceof HTMLVideoElement)) continue;
            const existing = videoMap.get(target);
            if (existing) {
                renderOverlay(existing);
                continue;
            }
            target.removeAttribute(PENDING);
            tryInjectOrDefer(target);
            continue;
        }

        for (const node of mutation.addedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            const el = node as Element;
            hasChildChanges = true;

            if (el.tagName === 'VIDEO') observeVideo(el as HTMLVideoElement);
            el.querySelectorAll<HTMLVideoElement>('video').forEach(observeVideo);

            if (el.tagName === 'SOURCE' && el.parentElement?.tagName === 'VIDEO') {
                const parentVideo = el.parentElement as HTMLVideoElement;
                if (parentVideo.getAttribute(ATTR) !== 'true') {
                    tryInjectOrDefer(parentVideo);
                }
            }
        }

        for (const node of mutation.removedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            const el = node as Element;
            hasChildChanges = true;
            el.querySelectorAll<HTMLVideoElement>(`video[${ATTR}]`).forEach(cleanupVideo);
            if (el.tagName === 'VIDEO' && el.getAttribute(ATTR) === 'true') {
                cleanupVideo(el as HTMLVideoElement);
            }
        }
    }

    if (hasChildChanges) scheduleRescan();
});

async function init() {
    await ready;
    if (!getState().siteAllowed) return;
    document.querySelectorAll<HTMLVideoElement>('video').forEach(observeVideo);
}

void init();
