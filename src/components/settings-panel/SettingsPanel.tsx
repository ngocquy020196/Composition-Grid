import React from 'react';
import type { LocaleCode, Settings } from '../../types';
import { OverlayToggleSection } from './OverlayToggleSection';
import { GridSelectorSection } from './GridSelectorSection';
import { AppearanceSection } from './AppearanceSection';
import { PreferencesSection } from './PreferencesSection';

export interface SettingsPanelProps {
    settings: Settings;
    lang: LocaleCode;
    update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
    onReset: () => void;
    onOpenSiteRules?: () => void;
    onReplayTour?: () => void;
    fileAccessAllowed?: boolean | null;
    onOpenExtensionSettings?: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
    settings,
    lang,
    update,
    onReset,
    onOpenSiteRules,
    onReplayTour,
    fileAccessAllowed,
    onOpenExtensionSettings,
}) => (
    <>
        <OverlayToggleSection settings={settings} lang={lang} update={update} />
        <div className="divider" />
        <GridSelectorSection settings={settings} lang={lang} update={update} />
        <AppearanceSection settings={settings} lang={lang} update={update} />
        <PreferencesSection
            settings={settings}
            lang={lang}
            update={update}
            onOpenSiteRules={onOpenSiteRules}
            onReset={onReset}
            onReplayTour={onReplayTour}
            fileAccessAllowed={fileAccessAllowed}
            onOpenExtensionSettings={onOpenExtensionSettings}
        />
    </>
);
