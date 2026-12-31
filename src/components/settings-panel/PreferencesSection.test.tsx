import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '../../types';
import { PreferencesSection } from './PreferencesSection';

describe('PreferencesSection — Reset to Defaults confirmation', () => {
    afterEach(() => {
        cleanup();
    });

    it('asks for confirmation before calling onReset and supports Cancel / Escape / Confirm', () => {
        const onReset = vi.fn();
        const update = vi.fn();

        const { getByText, queryByText } = render(
            <PreferencesSection
                settings={DEFAULT_SETTINGS}
                lang="en"
                update={update}
                onOpenSiteRules={() => {}}
                onReset={onReset}
            />,
        );

        // 1. Clicking "Reset to Defaults" shows inline confirmation instead of resetting immediately
        fireEvent.click(getByText('Reset to Defaults'));
        expect(onReset).not.toHaveBeenCalled();
        expect(getByText('Reset to defaults?')).toBeTruthy();

        // 2. Clicking "Cancel" aborts without calling onReset
        fireEvent.click(getByText('Cancel'));
        expect(onReset).not.toHaveBeenCalled();
        expect(queryByText('Reset to defaults?')).toBeNull();

        // 3. Pressing Escape also aborts confirmation
        fireEvent.click(getByText('Reset to Defaults'));
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onReset).not.toHaveBeenCalled();
        expect(queryByText('Reset to defaults?')).toBeNull();

        // 4. Clicking "Confirm" invokes onReset and exits confirmation state
        fireEvent.click(getByText('Reset to Defaults'));
        fireEvent.click(getByText('Confirm'));
        expect(onReset).toHaveBeenCalledTimes(1);
        expect(queryByText('Reset to defaults?')).toBeNull();
    });
});
