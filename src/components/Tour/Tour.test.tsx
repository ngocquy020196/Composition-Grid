import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '../../types';
import { SettingsPanel } from '../settings-panel';
import Tour from './Tour';
import { TOUR_STEPS } from './tourSteps';

describe('Interactive Tour (Guide)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        Element.prototype.scrollIntoView = vi.fn();
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('matches all 11 SettingsPanel targets and skips [data-tour="current-site"] when not on an http/https tab', () => {
        const onComplete = vi.fn();

        const { getByText, container } = render(
            <div>
                <SettingsPanel
                    settings={DEFAULT_SETTINGS}
                    lang="en"
                    update={() => {}}
                    onReset={() => {}}
                    onOpenSiteRules={() => {}}
                />
                <Tour lang="en" onComplete={onComplete} />
            </div>,
        );

        // Verify all 11 non-site-bar TOUR_STEPS exist in SettingsPanel DOM
        const panelTargets = TOUR_STEPS.filter((s) => s.target !== '[data-tour="current-site"]');
        expect(panelTargets.length).toBe(11);
        for (const s of panelTargets) {
            expect(container.querySelector(s.target)).not.toBeNull();
        }

        // Starts at 1 / 11 ("Image Overlay") since current-site row is not mounted
        expect(getByText('1 / 11')).toBeTruthy();
        expect(container.querySelector('.tour-title')?.textContent).toBe('Image Overlay');

        // Advance through Video -> Display Mode -> Auto-Contrast
        fireEvent.click(getByText('Next'));
        act(() => {
            vi.advanceTimersByTime(200);
        });
        expect(getByText('2 / 11')).toBeTruthy();
        expect(container.querySelector('.tour-title')?.textContent).toBe('Video Overlay');

        fireEvent.click(getByText('Next'));
        act(() => {
            vi.advanceTimersByTime(200);
        });
        expect(container.querySelector('.tour-title')?.textContent).toBe('Display Mode');

        fireEvent.click(getByText('Next'));
        act(() => {
            vi.advanceTimersByTime(200);
        });
        expect(container.querySelector('.tour-title')?.textContent).toBe('Auto-Contrast');

        // Escape exits tour cleanly
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('includes [data-tour="current-site"] as Step 1 / 12 when active website toggle is mounted', () => {
        const onComplete = vi.fn();

        const { getByText, container } = render(
            <div>
                <div data-tour="current-site">example.com</div>
                <SettingsPanel
                    settings={DEFAULT_SETTINGS}
                    lang="en"
                    update={() => {}}
                    onReset={() => {}}
                />
                <Tour lang="en" onComplete={onComplete} />
            </div>,
        );

        expect(getByText('1 / 12')).toBeTruthy();
        expect(container.querySelector('.tour-title')?.textContent).toBe('Current Site');
    });
});
