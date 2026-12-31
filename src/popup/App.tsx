import React, { useEffect, useState } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useLocale } from '../hooks/useLocale';
import { openExtensionSettingsPage, openSiteRulesTab } from '../utils/extension-tabs';
import { t } from '../i18n';
import { CloseIcon, HeartIcon } from '../components/icons';
import { BrandHeader, SettingsPanel } from '../components/settings-panel';
import Tour from '../components/Tour/Tour';
import { SiteQuickToggle } from './SiteQuickToggle';

const App: React.FC = () => {
    const { settings, loaded, update, updateMany, reset } = useSettings();
    const lang = useLocale(settings.language);
    const [showDonate, setShowDonate] = useState(false);
    const [showTour, setShowTour] = useState(false);

    useEffect(() => {
        document.documentElement.dataset.theme = settings.theme;
    }, [settings.theme]);

    useEffect(() => {
        chrome.storage.local.get('donateDismissedAt', (result) => {
            const dismissed = result.donateDismissedAt as number | undefined;
            if (!dismissed || Date.now() - dismissed > 24 * 60 * 60 * 1000) {
                setShowDonate(true);
            }
        });
    }, []);

    useEffect(() => {
        chrome.storage.local.get('tourCompleted', (result) => {
            if (!result.tourCompleted) {
                setShowTour(true);
            }
        });
    }, []);

    const completeTour = () => {
        setShowTour(false);
        chrome.storage.local.set({ tourCompleted: true });
    };

    if (!loaded) return null;

    const rawAuthorUrl = t('authorWebsite', lang);
    const safeAuthorUrl = /^https:\/\//i.test(rawAuthorUrl) ? rawAuthorUrl : 'https://ngocquy.dev';

    return (
        <div className="popup-container">
            <BrandHeader lang={lang} />

            <SiteQuickToggle
                settings={settings}
                lang={lang}
                updateMany={updateMany}
                onOpenExtensionSettings={openExtensionSettingsPage}
            />

            <SettingsPanel
                settings={settings}
                lang={lang}
                update={update}
                onReset={reset}
                onOpenSiteRules={() => void openSiteRulesTab()}
                onReplayTour={() => setShowTour(true)}
            />

            {showDonate && (
                <div className="donate-notice">
                    <button
                        type="button"
                        className="donate-close"
                        onClick={() => {
                            setShowDonate(false);
                            chrome.storage.local.set({ donateDismissedAt: Date.now() });
                        }}
                        aria-label={t('close', lang)}
                    >
                        <CloseIcon size={12} />
                    </button>
                    <p>{t('donateMessage', lang)}</p>
                    <a
                        href="https://buymeacoffee.com/ngocquy.dev"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <HeartIcon size={14} />
                        {t('buyMeCoffee', lang)}
                    </a>
                </div>
            )}

            <footer className="popup-footer">
                <span>
                    {t('version', lang)} {chrome.runtime.getManifest().version}
                </span>
                <br />
                <span>
                    {t('poweredBy', lang)}{' '}
                    <a href={safeAuthorUrl} target="_blank" rel="noopener noreferrer">
                        {t('authorName', lang)}
                    </a>
                </span>
            </footer>

            {showTour && <Tour lang={lang} onComplete={completeTour} />}
        </div>
    );
};

export default App;
