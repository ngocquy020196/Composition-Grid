import React, { useEffect, useState } from 'react';
import type { LocaleCode, Settings } from '../types';
import { MSG, type TabInfoResponse } from '../constants/messages';
import { isHostAllowed, normalizeHost, toggleHostRule } from '../utils/site-rules';
import { t } from '../i18n';
import { GlobeIcon } from '../components/icons';
import { ToggleSwitch } from '../components/settings-panel';

interface SiteQuickToggleProps {
    settings: Settings;
    lang: LocaleCode;
    updateMany: (patch: Partial<Settings>) => void;
}

export const SiteQuickToggle: React.FC<SiteQuickToggleProps> = ({ settings, lang, updateMany }) => {
    const [activeHost, setActiveHost] = useState<string>('');

    useEffect(() => {
        if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;

        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            const tabId = tabs[0]?.id;
            if (tabId === undefined) return;

            try {
                const info = (await chrome.tabs.sendMessage(tabId, {
                    type: MSG.GET_TAB_INFO,
                })) as TabInfoResponse | undefined;

                if (
                    info &&
                    (info.protocol === 'http:' || info.protocol === 'https:') &&
                    info.hostname
                ) {
                    const cleanHost = normalizeHost(info.hostname);
                    if (cleanHost) {
                        setActiveHost(cleanHost);
                    }
                }
            } catch {
                // Content script unreachable (internal browser page or restricted tab)
            }
        });
    }, []);

    if (!activeHost) return null;

    const siteAllowed = isHostAllowed(activeHost, settings);
    return (
        <div className="setting-row site-quick-row" data-tour="current-site">
            <div className="site-quick-info">
                <GlobeIcon size={14} className="site-quick-icon" />
                <div className="site-quick-labels">
                    <span className="site-quick-caption">{t('currentSite', lang)}</span>
                    <span className="site-quick-host" title={activeHost}>
                        {activeHost}
                    </span>
                </div>
            </div>
            <ToggleSwitch
                checked={siteAllowed}
                onChange={() => updateMany(toggleHostRule(activeHost, settings))}
                ariaLabel={t('ariaToggleCurrentSite', lang)}
                lang={lang}
            />
        </div>
    );
};
