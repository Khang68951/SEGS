"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { Language, TranslationKey, getTranslation } from "../i18n/translations";

const LANGUAGE_STORAGE_KEY = "segs-language";
const LANGUAGE_CHANGE_EVENT = "segs-language-change";

function getLanguageSnapshot(): Language {
    try {
        const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        return stored === "vi" ? "vi" : "en";
    } catch {
        return "en";
    }
}

function getServerLanguageSnapshot(): Language {
    return "en";
}

function subscribeToLanguage(onStoreChange: () => void) {
    const handleStorage = (event: StorageEvent) => {
        if (event.key === LANGUAGE_STORAGE_KEY || event.key === null) {
            onStoreChange();
        }
    };
    const handleLocalChange = () => onStoreChange();

    window.addEventListener("storage", handleStorage);
    window.addEventListener(LANGUAGE_CHANGE_EVENT, handleLocalChange);

    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleLocalChange);
    };
}

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType>({
    language: "en",
    setLanguage: () => { },
    t: (key: TranslationKey) => key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const language = useSyncExternalStore(
        subscribeToLanguage,
        getLanguageSnapshot,
        getServerLanguageSnapshot
    );

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const setLanguage = useCallback((lang: Language) => {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
        window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
    }, []);

    const t = useCallback(
        (key: TranslationKey): string => {
            return getTranslation(key, language);
        },
        [language]
    );

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    return useContext(LanguageContext);
}
