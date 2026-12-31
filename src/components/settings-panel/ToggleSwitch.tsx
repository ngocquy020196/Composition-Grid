import React from 'react';
import type { LocaleCode } from '../../types';
import { t } from '../../i18n';

interface ToggleSwitchProps {
    checked: boolean;
    onChange: (next: boolean) => void;
    ariaLabel: string;
    lang: LocaleCode;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
    checked,
    onChange,
    ariaLabel,
    lang,
}) => (
    <button
        type="button"
        className={`toggle-btn ${checked ? 'active' : ''}`}
        onClick={() => onChange(!checked)}
        aria-label={ariaLabel}
        aria-pressed={checked}
    >
        <span className="toggle-knob" />
        <span className="toggle-text">{checked ? t('enabled', lang) : t('disabled', lang)}</span>
    </button>
);
