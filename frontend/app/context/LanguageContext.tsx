"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Language, TranslationKey, getTranslation } from "../i18n/translations";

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
    const [language, setLanguageState] = useState<Language>("en");

    useEffect(() => {
        const stored = localStorage.getItem("segs-language") as Language | null;
        if (stored === "en" || stored === "vi") {
            setLanguageState(stored);
        }
    }, []);

    const setLanguage = useCallback((lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem("segs-language", lang);
        document.documentElement.setAttribute("lang", lang === "vi" ? "vi" : "en");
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
