"use client";

import React from "react";
import { ThemeProvider } from "../context/ThemeContext";
import { LanguageProvider } from "../context/LanguageContext";
import { SettingsProvider } from "../context/SettingsContext";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider>
            <LanguageProvider>
                <SettingsProvider>{children}</SettingsProvider>
            </LanguageProvider>
        </ThemeProvider>
    );
}
