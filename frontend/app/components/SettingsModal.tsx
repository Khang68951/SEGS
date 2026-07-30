"use client";

import React from "react";
import { X, Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";
import { useSettings, DefaultSettings } from "../context/SettingsContext";

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const { theme, setTheme } = useTheme();
    const { language, setLanguage, t } = useLanguage();
    const { defaults, updateDefaults } = useSettings();

    if (!isOpen) return null;

    const handleQuestionCountChange = (value: number) => {
        updateDefaults({ questionCount: Math.max(1, Math.min(30, value)) });
    };

    const handleTypeToggle = (type: keyof DefaultSettings["types"]) => {
        updateDefaults({
            types: { ...defaults.types, [type]: !defaults.types[type] },
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-md mx-4 bg-[var(--color-bg-surface)] border border-[var(--color-text-muted)]/20 rounded-2xl shadow-2xl p-6 space-y-6 animate-in fade-in zoom-in">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
                        {t("settings.title")}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-text-muted)]/10 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* ── Theme ── */}
                <div className="space-y-3">
                    <label className="text-sm font-semibold text-[var(--color-text-primary)] block">
                        {t("settings.theme")}
                    </label>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setTheme("light")}
                            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${theme === "light"
                                ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                }`}
                        >
                            <Sun className="h-4 w-4" />
                            {t("settings.light")}
                        </button>
                        <button
                            onClick={() => setTheme("dark")}
                            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${theme === "dark"
                                ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                }`}
                        >
                            <Moon className="h-4 w-4" />
                            {t("settings.dark")}
                        </button>
                    </div>
                </div>

                {/* ── Language ── */}
                <div className="space-y-3">
                    <label className="text-sm font-semibold text-[var(--color-text-primary)] block">
                        {t("settings.language")}
                    </label>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setLanguage("en")}
                            className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${language === "en"
                                ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                }`}
                        >
                            {t("settings.english")}
                        </button>
                        <button
                            onClick={() => setLanguage("vi")}
                            className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${language === "vi"
                                ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                }`}
                        >
                            {t("settings.vietnamese")}
                        </button>
                    </div>
                </div>

                {/* ── Default Quiz Settings ── */}
                <div className="space-y-4">
                    <label className="text-sm font-semibold text-[var(--color-text-primary)] block">
                        {t("settings.defaults")}
                    </label>

                    {/* Default Question Count */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-[var(--color-text-secondary)]">
                                {t("settings.defaultQuestionCount")}
                            </span>
                            <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 rounded-md px-2 py-0.5">
                                {defaults.questionCount} {t("config.questions")}
                            </span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="30"
                            value={defaults.questionCount}
                            onChange={(e) => handleQuestionCountChange(parseInt(e.target.value))}
                            className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            style={{
                                background:
                                    theme === "light"
                                        ? "linear-gradient(to right, #6366f1 0%, #6366f1 " +
                                        ((defaults.questionCount / 30) * 100) +
                                        "%, #d1d5db " +
                                        ((defaults.questionCount / 30) * 100) +
                                        "%, #d1d5db 100%)"
                                        : "linear-gradient(to right, #6366f1 0%, #6366f1 " +
                                        ((defaults.questionCount / 30) * 100) +
                                        "%, #1f2937 " +
                                        ((defaults.questionCount / 30) * 100) +
                                        "%, #1f2937 100%)",
                            }}
                        />
                        <div className="flex justify-between text-[10px] text-[var(--color-text-muted)] font-mono">
                            <span>1</span>
                            <span>30</span>
                        </div>
                    </div>

                    {/* Default Question Types */}
                    <div className="space-y-2">
                        <span className="text-xs text-[var(--color-text-secondary)]">
                            {t("settings.defaultQuestionTypes")}
                        </span>
                        <div className="grid grid-cols-1 gap-2">
                            <label
                                className={`flex items-center justify-between border rounded-xl p-3 cursor-pointer transition-all active:scale-98 ${defaults.types.multipleChoice
                                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                                    : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                    }`}
                            >
                                <span className="text-xs font-medium">{t("config.multipleChoice")}</span>
                                <input
                                    type="checkbox"
                                    checked={defaults.types.multipleChoice}
                                    onChange={() => handleTypeToggle("multipleChoice")}
                                    className="rounded border-gray-600 text-indigo-600 focus:ring-indigo-600"
                                />
                            </label>
                            <label
                                className={`flex items-center justify-between border rounded-xl p-3 cursor-pointer transition-all active:scale-98 ${defaults.types.fillInTheBlank
                                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                                    : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                    }`}
                            >
                                <span className="text-xs font-medium">{t("config.fillInBlank")}</span>
                                <input
                                    type="checkbox"
                                    checked={defaults.types.fillInTheBlank}
                                    onChange={() => handleTypeToggle("fillInTheBlank")}
                                    className="rounded border-gray-600 text-indigo-600 focus:ring-indigo-600"
                                />
                            </label>
                            <label
                                className={`flex items-center justify-between border rounded-xl p-3 cursor-pointer transition-all active:scale-98 ${defaults.types.shortAnswer
                                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                                    : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                    }`}
                            >
                                <span className="text-xs font-medium">{t("config.shortAnswer")}</span>
                                <input
                                    type="checkbox"
                                    checked={defaults.types.shortAnswer}
                                    onChange={() => handleTypeToggle("shortAnswer")}
                                    className="rounded border-gray-600 text-indigo-600 focus:ring-indigo-600"
                                />
                            </label>
                        </div>
                    </div>

                    {/* Default Generation Mode */}
                    <div className="space-y-2">
                        <span className="text-xs text-[var(--color-text-secondary)]">
                            {t("settings.defaultMode")}
                        </span>
                        <div className="flex gap-3">
                            <button
                                onClick={() => updateDefaults({ mode: "theory" })}
                                className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${defaults.mode === "theory"
                                    ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                    : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                    }`}
                            >
                                {t("config.modeTheory")}
                            </button>
                            <button
                                onClick={() => updateDefaults({ mode: "formula_practice" })}
                                className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all active:scale-98 ${defaults.mode === "formula_practice"
                                    ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                                    : "border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/40"
                                    }`}
                            >
                                {t("config.modeFormula")}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
