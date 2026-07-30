"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export interface DefaultSettings {
    questionCount: number;
    mode: "theory" | "formula_practice";
    types: {
        multipleChoice: boolean;
        shortAnswer: boolean;
        fillInTheBlank: boolean;
    };
}

const DEFAULT_SETTINGS: DefaultSettings = {
    questionCount: 20,
    mode: "theory",
    types: {
        multipleChoice: true,
        shortAnswer: false,
        fillInTheBlank: false,
    },
};

const SETTINGS_STORAGE_KEY = "segs-defaults";
const SETTINGS_CHANGE_EVENT = "segs-defaults-change";

let cachedSettingsRaw: string | null | undefined;
let cachedSettings: DefaultSettings = DEFAULT_SETTINGS;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function parseStoredSettings(raw: string | null): DefaultSettings {
    if (!raw) return DEFAULT_SETTINGS;

    try {
        const parsed: unknown = JSON.parse(raw);
        if (!isRecord(parsed)) return DEFAULT_SETTINGS;

        const parsedTypes = isRecord(parsed.types) ? parsed.types : {};
        const rawQuestionCount = parsed.questionCount;
        const questionCount = typeof rawQuestionCount === "number" && Number.isFinite(rawQuestionCount)
            ? Math.max(1, Math.min(30, rawQuestionCount))
            : DEFAULT_SETTINGS.questionCount;

        return {
            questionCount,
            mode: parsed.mode === "formula_practice" ? "formula_practice" : "theory",
            types: {
                multipleChoice: typeof parsedTypes.multipleChoice === "boolean"
                    ? parsedTypes.multipleChoice
                    : DEFAULT_SETTINGS.types.multipleChoice,
                shortAnswer: typeof parsedTypes.shortAnswer === "boolean"
                    ? parsedTypes.shortAnswer
                    : DEFAULT_SETTINGS.types.shortAnswer,
                fillInTheBlank: typeof parsedTypes.fillInTheBlank === "boolean"
                    ? parsedTypes.fillInTheBlank
                    : DEFAULT_SETTINGS.types.fillInTheBlank,
            },
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
}

function getSettingsSnapshot(): DefaultSettings {
    let raw: string | null;
    try {
        raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    } catch {
        return DEFAULT_SETTINGS;
    }

    if (raw !== cachedSettingsRaw) {
        cachedSettingsRaw = raw;
        cachedSettings = parseStoredSettings(raw);
    }

    return cachedSettings;
}

function getServerSettingsSnapshot(): DefaultSettings {
    return DEFAULT_SETTINGS;
}

function subscribeToSettings(onStoreChange: () => void) {
    const handleStorage = (event: StorageEvent) => {
        if (event.key === SETTINGS_STORAGE_KEY || event.key === null) {
            onStoreChange();
        }
    };
    const handleLocalChange = () => onStoreChange();

    window.addEventListener("storage", handleStorage);
    window.addEventListener(SETTINGS_CHANGE_EVENT, handleLocalChange);

    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(SETTINGS_CHANGE_EVENT, handleLocalChange);
    };
}

function persistSettings(settings: DefaultSettings) {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(SETTINGS_CHANGE_EVENT));
}

interface SettingsContextType {
    defaults: DefaultSettings;
    updateDefaults: (settings: Partial<DefaultSettings>) => void;
    resetDefaults: () => void;
}

const SettingsContext = createContext<SettingsContextType>({
    defaults: DEFAULT_SETTINGS,
    updateDefaults: () => { },
    resetDefaults: () => { },
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const defaults = useSyncExternalStore(
        subscribeToSettings,
        getSettingsSnapshot,
        getServerSettingsSnapshot
    );

    const updateDefaults = useCallback((partial: Partial<DefaultSettings>) => {
        const current = getSettingsSnapshot();
        persistSettings({
            ...current,
            ...partial,
            types: partial.types ? { ...current.types, ...partial.types } : current.types,
        });
    }, []);

    const resetDefaults = useCallback(() => {
        persistSettings(DEFAULT_SETTINGS);
    }, []);

    return (
        <SettingsContext.Provider value={{ defaults, updateDefaults, resetDefaults }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
