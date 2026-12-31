import React, { useEffect, useState } from 'react';
import type { SiteMode } from '../types';
import { useSettings } from '../hooks/useSettings';
import { useLocale } from '../hooks/useLocale';
import { openExtensionSettingsPage } from '../utils/extension-tabs';
import { normalizeHost } from '../utils/site-rules';
import { t } from '../i18n';
import { CloseIcon } from '../components/icons';
import { BrandHeader, SettingsPanel } from '../components/settings-panel';

const SITE_MODES: SiteMode[] = ['all', 'block', 'allow'];
const MODE_LABELS = {
    all: 'siteModeAll',
    block: 'siteModeBlock',
    allow: 'siteModeAllow',
} as const;
const MODE_DESCS = {
    all: 'siteModeAllDesc',
    block: 'siteModeBlockDesc',
    allow: 'siteModeAllowDesc',
} as const;

const Options: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'settings' | 'sites'>(() =>
        window.location.hash === '#sites' ? 'sites' : 'settings',
    );
    const { settings, loaded, update, reset } = useSettings();
    const [newSite, setNewSite] = useState('');
    const [fileAccessAllowed, setFileAccessAllowed] = useState<boolean | null>(null);
    const [showFileHint, setShowFileHint] = useState(false);
    const lang = useLocale(settings.language);

    useEffect(() => {
        document.documentElement.dataset.theme = settings.theme;
    }, [settings.theme]);

    useEffect(() => {
        const handleHashChange = () => {
            setActiveTab(window.location.hash === '#sites' ? 'sites' : 'settings');
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    useEffect(() => {
        if (typeof chrome !== 'undefined' && chrome.extension?.isAllowedFileSchemeAccess) {
            chrome.extension.isAllowedFileSchemeAccess((allowed) => {
                const isAllowed = Boolean(allowed);
                setFileAccessAllowed(isAllowed);
                if (!isAllowed) {
                    chrome.storage.local.get('fileHintDismissed', (res) => {
                        if (!res.fileHintDismissed) {
                            setShowFileHint(true);
                        }
                    });
                }
            });
        }
    }, []);

    if (!loaded) return null;

    const listKey = settings.siteMode === 'block' ? 'blockList' : 'allowList';
    const currentList = settings.siteMode === 'block' ? settings.blockList : settings.allowList;

    const switchTab = (tab: 'settings' | 'sites') => {
        setActiveTab(tab);
        window.history.replaceState(null, '', tab === 'sites' ? '#sites' : '#');
    };

    const addSite = () => {
        const site = normalizeHost(newSite);
        if (!site) return;
        if (currentList.includes(site)) {
            setNewSite('');
            return;
        }
        update(listKey, [...currentList, site]);
        setNewSite('');
    };

    const removeSite = (site: string) => {
        update(
            listKey,
            currentList.filter((s) => s !== site),
        );
    };

    return (
        <div className="options-wrapper">
            <div className="tab-bar">
                <button
                    type="button"
                    className={activeTab === 'settings' ? 'tab-active' : ''}
                    onClick={() => switchTab('settings')}
                >
                    {t('appName', lang)}
                </button>
                <button
                    type="button"
                    className={activeTab === 'sites' ? 'tab-active' : ''}
                    onClick={() => switchTab('sites')}
                >
                    {t('tabSiteRules', lang)}
                </button>
            </div>

            {activeTab === 'settings' && (
                <div className="popup-container">
                    <BrandHeader lang={lang} />

                    {fileAccessAllowed === false && showFileHint && (
                        <div className="file-access-notice">
                            <button
                                type="button"
                                className="donate-close"
                                aria-label={t('close', lang)}
                                onClick={() => {
                                    setShowFileHint(false);
                                    chrome.storage.local.set({ fileHintDismissed: true });
                                }}
                            >
                                <CloseIcon size={12} />
                            </button>
                            <p>{t('fileAccessNotice', lang)}</p>
                            <button type="button" onClick={openExtensionSettingsPage}>
                                {t('fileAccessAction', lang)}
                            </button>
                        </div>
                    )}

                    <SettingsPanel
                        settings={settings}
                        lang={lang}
                        update={update}
                        onReset={reset}
                        onOpenSiteRules={() => switchTab('sites')}
                        fileAccessAllowed={fileAccessAllowed}
                        onOpenExtensionSettings={openExtensionSettingsPage}
                    />
                </div>
            )}

            {activeTab === 'sites' && (
                <div className="popup-container">
                    <div className="mode-selector">
                        {SITE_MODES.map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                className={`mode-btn ${settings.siteMode === mode ? 'mode-active' : ''}`}
                                onClick={() => update('siteMode', mode)}
                            >
                                {t(MODE_LABELS[mode], lang)}
                            </button>
                        ))}
                    </div>

                    <p className="ignored-sites-desc">{t(MODE_DESCS[settings.siteMode], lang)}</p>

                    {settings.siteMode !== 'all' && (
                        <>
                            <div className="add-site-row">
                                <input
                                    type="text"
                                    placeholder={t('siteInputPlaceholder', lang)}
                                    aria-label={t('siteInputPlaceholder', lang)}
                                    value={newSite}
                                    onChange={(e) => setNewSite(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && addSite()}
                                />
                                <button type="button" className="add-site-btn" onClick={addSite}>
                                    {t('addSite', lang)}
                                </button>
                            </div>

                            {currentList.length === 0 ? (
                                <div className="empty-state">{t('noSites', lang)}</div>
                            ) : (
                                <div className="site-list">
                                    {currentList.map((site) => (
                                        <div key={site} className="site-item">
                                            <span>{site}</span>
                                            <button
                                                type="button"
                                                className="site-remove-btn"
                                                onClick={() => removeSite(site)}
                                                title={t('remove', lang)}
                                                aria-label={t('remove', lang)}
                                            >
                                                <CloseIcon size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default Options;
