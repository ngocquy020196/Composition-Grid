import React, { useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import type { LocaleCode } from '../../types';
import { t } from '../../i18n';
import { TOUR_STEPS, type TourStep } from './tourSteps';

interface TourProps {
    lang: LocaleCode;
    onComplete: () => void;
}

interface TourLayout {
    highlight: { top: number; left: number; width: number; height: number };
    tooltip: { top: number; left: number; arrowLeft: number; arrowDir: 'up' | 'down' };
}

const PAD = 6;
const GAP = 10;
const ARROW = 8;
const TIP_W = 280;

function resolveActiveSteps(): TourStep[] {
    const matched = TOUR_STEPS.filter((s) => Boolean(document.querySelector(s.target)));
    return matched.length > 0 ? matched : TOUR_STEPS;
}

const Tour: React.FC<TourProps> = ({ lang, onComplete }) => {
    const [activeSteps, setActiveSteps] = useState<TourStep[]>(resolveActiveSteps);
    const [step, setStep] = useState(0);
    const [entering, setEntering] = useState(true);
    const [sliding, setSliding] = useState<'next' | 'prev' | null>(null);
    const [layout, setLayout] = useState<TourLayout | null>(null);
    const tipRef = useRef<HTMLDivElement>(null);

    const safeIndex = Math.min(step, activeSteps.length - 1);
    const current = activeSteps[safeIndex];
    const total = activeSteps.length;

    // Sync mounted targets immediately after DOM commit (and again at 60ms for async SiteQuickToggle)
    useLayoutEffect(() => {
        setActiveSteps(resolveActiveSteps());
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setStep((curStep) => {
                if (curStep === 0) {
                    const refreshed = resolveActiveSteps();
                    setActiveSteps((prev) => (refreshed.length !== prev.length ? refreshed : prev));
                }
                return curStep;
            });
        }, 60);
        return () => clearTimeout(timer);
    }, []);

    // Calculate both highlight and tooltip positions in a single state update
    const recalc = useCallback(() => {
        const targetSelector = activeSteps[safeIndex]?.target;
        if (!targetSelector) return;
        const el = document.querySelector(targetSelector) as HTMLElement | null;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const tipH = tipRef.current?.offsetHeight || 140;
        const vpH = window.innerHeight;
        const vpW = window.innerWidth;

        // Auto-detect: place tooltip where there's more space
        let top: number;
        let arrowDir: 'up' | 'down';

        if (rect.top > vpH - rect.bottom) {
            top = rect.top - tipH - GAP - PAD;
            arrowDir = 'down';
        } else {
            top = rect.bottom + GAP + PAD;
            arrowDir = 'up';
        }

        top = Math.max(4, Math.min(top, vpH - tipH - 4));

        let left = rect.left + (rect.width - TIP_W) / 2;
        left = Math.max(8, Math.min(left, vpW - TIP_W - 8));

        const arrowLeft = Math.max(
            20,
            Math.min(rect.left + rect.width / 2 - left - ARROW, TIP_W - 40),
        );

        setLayout({
            highlight: {
                top: rect.top - PAD,
                left: rect.left - PAD,
                width: rect.width + PAD * 2,
                height: rect.height + PAD * 2,
            },
            tooltip: { top, left, arrowLeft, arrowDir },
        });
    }, [activeSteps, safeIndex]);

    // When step changes: scroll target into view, then recalculate
    useEffect(() => {
        const targetSelector = activeSteps[safeIndex]?.target;
        if (!targetSelector) return;
        const el = document.querySelector(targetSelector) as HTMLElement | null;
        if (!el) return;

        el.scrollIntoView({ behavior: 'instant', block: 'nearest' });
        recalc();

        const raf = requestAnimationFrame(recalc);
        return () => cancelAnimationFrame(raf);
    }, [activeSteps, safeIndex, recalc]);

    // Keep positions synced during scroll and resize
    useEffect(() => {
        let scrollRaf = 0;
        const onScroll = () => {
            cancelAnimationFrame(scrollRaf);
            scrollRaf = requestAnimationFrame(recalc);
        };

        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll, true);
            window.removeEventListener('resize', onScroll);
            cancelAnimationFrame(scrollRaf);
        };
    }, [recalc]);

    // Entrance fade
    useEffect(() => {
        const id = requestAnimationFrame(() => setEntering(false));
        return () => cancelAnimationFrame(id);
    }, []);

    const goTo = useCallback((nextStep: number, dir: 'next' | 'prev') => {
        setSliding(dir);
        setTimeout(() => {
            setStep(nextStep);
            setSliding(null);
        }, 180);
    }, []);

    const next = useCallback(() => {
        if (safeIndex < total - 1) goTo(safeIndex + 1, 'next');
        else onComplete();
    }, [safeIndex, total, goTo, onComplete]);

    const prev = useCallback(() => {
        if (safeIndex > 0) goTo(safeIndex - 1, 'prev');
    }, [safeIndex, goTo]);

    const skip = useCallback(() => onComplete(), [onComplete]);

    // Keyboard navigation
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight' || e.key === 'Enter') next();
            else if (e.key === 'ArrowLeft') prev();
            else if (e.key === 'Escape') skip();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [next, prev, skip]);

    const slideClass = sliding ? `tour-tip-slide-${sliding}` : '';
    const hl = layout?.highlight;
    const tip = layout?.tooltip;

    return (
        <div className={`tour-root ${entering ? '' : 'tour-active'}`}>
            {hl && (
                <div
                    className="tour-cutout"
                    style={{ top: hl.top, left: hl.left, width: hl.width, height: hl.height }}
                    onClick={skip}
                />
            )}

            {tip && current && (
                <div
                    ref={tipRef}
                    className={`tour-tip ${slideClass}`}
                    style={{ top: tip.top, left: tip.left }}
                >
                    <div
                        className={`tour-arrow tour-arrow-${tip.arrowDir}`}
                        style={{
                            left: tip.arrowLeft,
                            ...(tip.arrowDir === 'up' ? { top: -ARROW } : { bottom: -ARROW }),
                        }}
                    />

                    <div className="tour-counter">
                        {safeIndex + 1} / {total}
                    </div>

                    <h3 className="tour-title">{t(current.titleKey, lang)}</h3>
                    <p className="tour-desc">{t(current.descriptionKey, lang)}</p>

                    <div className="tour-bar">
                        <div
                            className="tour-bar-fill"
                            style={{ width: `${((safeIndex + 1) / total) * 100}%` }}
                        />
                    </div>

                    <div className="tour-nav">
                        <button type="button" className="tour-btn tour-btn-skip" onClick={skip}>
                            {t('tourSkip', lang)}
                        </button>
                        <div className="tour-nav-right">
                            {safeIndex > 0 && (
                                <button
                                    type="button"
                                    className="tour-btn tour-btn-prev"
                                    onClick={prev}
                                >
                                    {t('tourPrev', lang)}
                                </button>
                            )}
                            <button type="button" className="tour-btn tour-btn-next" onClick={next}>
                                {safeIndex === total - 1
                                    ? t('tourFinish', lang)
                                    : t('tourNext', lang)}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tour;
