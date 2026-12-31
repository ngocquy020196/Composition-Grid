import React from 'react';
import type { LocaleCode } from '../../types';
import { t } from '../../i18n';

interface BrandHeaderProps {
    lang: LocaleCode;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({ lang }) => (
    <header className="popup-header">
        <div className="header-icon">
            <img
                src={chrome.runtime.getURL('icons/icon128.svg')}
                alt={t('appName', lang)}
                width="36"
                height="36"
            />
        </div>
        <div className="header-text">
            <h1>{t('appName', lang)}</h1>
            <p>{t('appTagline', lang)}</p>
        </div>
    </header>
);
