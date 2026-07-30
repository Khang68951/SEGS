"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "segs-theme";
const THEME_CHANGE_EVENT = "segs-theme-change";
const LIGHT_THEME_QUERY = "(prefers-color-scheme: light)";

function getThemeSnapshot(): Theme {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === "light" || stored === "dark") return stored;
    } catch {
        return "dark";
    }

    return window.matchMedia(LIGHT_THEME_QUERY).matches ? "light" : "dark";
}

function getServerThemeSnapshot(): Theme {
    return "dark";
}

function subscribeToTheme(onStoreChange: () => void) {
    const mediaQuery = window.matchMedia(LIGHT_THEME_QUERY);
    const handleStorage = (event: StorageEvent) => {
        if (event.key === THEME_STORAGE_KEY || event.key === null) {
            onStoreChange();
        }
    };
    const handleLocalChange = () => onStoreChange();
    const handleMediaChange = () => onStoreChange();

    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_CHANGE_EVENT, handleLocalChange);
    mediaQuery.addEventListener("change", handleMediaChange);

    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(THEME_CHANGE_EVENT, handleLocalChange);
        mediaQuery.removeEventListener("change", handleMediaChange);
    };
}

function persistTheme(theme: Theme) {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
    theme: "dark",
    toggleTheme: () => { },
    setTheme: () => { },
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useSyncExternalStore(
        subscribeToTheme,
        getThemeSnapshot,
        getServerThemeSnapshot
    );

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem(THEME_STORAGE_KEY, theme);
    }, [theme]);

    const toggleTheme = useCallback(() => {
        persistTheme(theme === "dark" ? "light" : "dark");
    }, [theme]);

    const setTheme = useCallback((t: Theme) => {
        persistTheme(t);
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}
