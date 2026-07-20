"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface DefaultSettings {
    questionCount: number;
    types: {
        multipleChoice: boolean;
        shortAnswer: boolean;
        fillInTheBlank: boolean;
    };
}

const DEFAULT_SETTINGS: DefaultSettings = {
    questionCount: 20,
    types: {
        multipleChoice: true,
        shortAnswer: false,
        fillInTheBlank: false,
    },
};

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
    const [defaults, setDefaults] = useState<DefaultSettings>(DEFAULT_SETTINGS);

    // Load from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem("segs-defaults");
            if (stored) {
                const parsed = JSON.parse(stored);
                setDefaults({
                    questionCount: parsed.questionCount ?? DEFAULT_SETTINGS.questionCount,
                    types: {
                        multipleChoice: parsed.types?.multipleChoice ?? DEFAULT_SETTINGS.types.multipleChoice,
                        shortAnswer: parsed.types?.shortAnswer ?? DEFAULT_SETTINGS.types.shortAnswer,
                        fillInTheBlank: parsed.types?.fillInTheBlank ?? DEFAULT_SETTINGS.types.fillInTheBlank,
                    },
                });
            }
        } catch {
            // If localStorage is corrupted, keep defaults
        }
    }, []);

    // Persist to localStorage on change
    useEffect(() => {
        localStorage.setItem("segs-defaults", JSON.stringify(defaults));
    }, [defaults]);

    const updateDefaults = useCallback((partial: Partial<DefaultSettings>) => {
        setDefaults((prev) => ({
            ...prev,
            ...partial,
            types: partial.types ? { ...prev.types, ...partial.types } : prev.types,
        }));
    }, []);

    const resetDefaults = useCallback(() => {
        setDefaults(DEFAULT_SETTINGS);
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
