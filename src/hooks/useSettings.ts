import { useState, useEffect, useCallback, useRef } from 'react';
import { Settings, DEFAULT_SETTINGS } from '../types';
import { getSettings, saveSettings, onSettingsChanged } from '../utils/storage';

const DEBOUNCE_MS = 300;

export function useSettings() {
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
    const [loaded, setLoaded] = useState(false);
    const debounceTimers = useRef<Map<keyof Settings, ReturnType<typeof setTimeout>>>(new Map());
    const pendingPatch = useRef<Partial<Settings>>({});

    const flushPending = useCallback(() => {
        debounceTimers.current.forEach((timer) => clearTimeout(timer));
        debounceTimers.current.clear();

        const keys = Object.keys(pendingPatch.current) as (keyof Settings)[];
        if (keys.length === 0) return;

        const patch = { ...pendingPatch.current };
        pendingPatch.current = {};
        void saveSettings(patch);
    }, []);

    useEffect(() => {
        getSettings().then((s) => {
            setSettings(s);
            setLoaded(true);
        });

        const unsubscribe = onSettingsChanged((newSettings) => {
            setSettings((prev) => ({
                ...prev,
                ...newSettings,
                // Preserve any local slider/toggle changes still waiting to flush
                ...pendingPatch.current,
            }));
        });

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                flushPending();
            }
        };

        window.addEventListener('pagehide', flushPending);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            unsubscribe();
            window.removeEventListener('pagehide', flushPending);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            flushPending();
        };
    }, [flushPending]);

    const update = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
        setSettings((prev) => ({ ...prev, [key]: value }));
        pendingPatch.current[key] = value;

        const existing = debounceTimers.current.get(key);
        if (existing) clearTimeout(existing);

        debounceTimers.current.set(
            key,
            setTimeout(() => {
                debounceTimers.current.delete(key);
                delete pendingPatch.current[key];
                void saveSettings({ [key]: value });
            }, DEBOUNCE_MS),
        );
    }, []);

    const updateMany = useCallback((patch: Partial<Settings>) => {
        setSettings((prev) => ({ ...prev, ...patch }));
        for (const key of Object.keys(patch) as (keyof Settings)[]) {
            const existing = debounceTimers.current.get(key);
            if (existing) {
                clearTimeout(existing);
                debounceTimers.current.delete(key);
            }
            delete pendingPatch.current[key];
        }
        void saveSettings(patch);
    }, []);

    const reset = useCallback(() => {
        debounceTimers.current.forEach((timer) => clearTimeout(timer));
        debounceTimers.current.clear();
        pendingPatch.current = {};
        setSettings(DEFAULT_SETTINGS);
        void saveSettings(DEFAULT_SETTINGS);
    }, []);

    return { settings, loaded, update, updateMany, reset, flushPending };
}
