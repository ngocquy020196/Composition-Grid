import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '../types';
import { useSettings } from './useSettings';

describe('useSettings', () => {
    let storedData: Record<string, unknown>;
    let setMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.useFakeTimers();
        storedData = { ...DEFAULT_SETTINGS };
        setMock = vi.fn((patch: Record<string, unknown>, cb?: () => void) => {
            Object.assign(storedData, patch);
            cb?.();
        });

        vi.stubGlobal('chrome', {
            storage: {
                sync: {
                    get: vi.fn((_defaults: unknown, cb: (res: unknown) => void) => {
                        cb({ ...storedData });
                    }),
                    set: setMock,
                },
                onChanged: {
                    addListener: vi.fn(),
                    removeListener: vi.fn(),
                },
            },
        });
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('loads initial settings and updates state immediately while debouncing storage writes', async () => {
        const { result } = renderHook(() => useSettings());

        await act(async () => {
            await Promise.resolve();
        });

        expect(result.current.loaded).toBe(true);

        act(() => {
            result.current.update('opacity', 0.4);
        });

        expect(result.current.settings.opacity).toBe(0.4);
        expect(setMock).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(300);
        });

        expect(setMock).toHaveBeenCalledTimes(1);
        expect(setMock).toHaveBeenCalledWith({ opacity: 0.4 }, expect.any(Function));
    });

    it('flushes pending debounced updates immediately on unmount (closing popup < 300ms)', async () => {
        const { result, unmount } = renderHook(() => useSettings());

        await act(async () => {
            await Promise.resolve();
        });

        act(() => {
            result.current.update('opacity', 0.25);
            result.current.update('autoContrast', true);
        });

        // Unmount after 20ms (well before the 300ms debounce timer fires)
        act(() => {
            vi.advanceTimersByTime(20);
            unmount();
        });

        expect(setMock).toHaveBeenCalledTimes(1);
        expect(setMock).toHaveBeenCalledWith(
            { opacity: 0.25, autoContrast: true },
            expect.any(Function),
        );
    });

    it('cancels pending timers on reset so stale writes do not overwrite defaults', async () => {
        const { result } = renderHook(() => useSettings());

        await act(async () => {
            await Promise.resolve();
        });

        act(() => {
            result.current.update('lineSize', 4.5);
            result.current.reset();
        });

        expect(setMock).toHaveBeenCalledTimes(1);
        expect(setMock).toHaveBeenCalledWith(DEFAULT_SETTINGS, expect.any(Function));

        act(() => {
            vi.advanceTimersByTime(500);
        });

        // No stale debounced write after reset
        expect(setMock).toHaveBeenCalledTimes(1);
        expect(result.current.settings.lineSize).toBe(DEFAULT_SETTINGS.lineSize);
    });
});
