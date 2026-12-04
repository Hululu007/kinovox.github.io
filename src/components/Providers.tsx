"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";

export type Lang = "zh" | "en";
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

interface AppPreferencesContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  themePref: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setThemePref: (pref: ThemePreference) => void;
  mounted: boolean;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

function resolveSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDom(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("zh");
  const [themePref, setThemePrefState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedLang = window.localStorage.getItem("kinovox-lang");
    if (savedLang === "en" || savedLang === "zh") {
      setLangState(savedLang);
    }

    const savedTheme = window.localStorage.getItem("kinovox-theme");
    const pref: ThemePreference =
      savedTheme === "light" || savedTheme === "dark" || savedTheme === "system"
        ? savedTheme
        : "system";
    setThemePrefState(pref);

    const updateResolved = () => {
      const next = pref === "system" ? resolveSystemTheme() : pref;
      setResolvedTheme(next);
      applyThemeToDom(next);
    };
    updateResolved();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      const latest = window.localStorage.getItem("kinovox-theme") || "system";
      if (latest === "system") {
        const next = resolveSystemTheme();
        setResolvedTheme(next);
        applyThemeToDom(next);
      }
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    window.localStorage.setItem("kinovox-lang", next);
  };

  const setThemePref = (pref: ThemePreference) => {
    setThemePrefState(pref);
    window.localStorage.setItem("kinovox-theme", pref);
    const next = pref === "system" ? resolveSystemTheme() : pref;
    setResolvedTheme(next);
    applyThemeToDom(next);
  };

  return (
    <AppPreferencesContext.Provider
      value={{ lang, setLang, themePref, resolvedTheme, setThemePref, mounted }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppPreferencesContext.Provider>
  );
}

export function usePrefs(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error("usePrefs must be used within Providers");
  }
  return ctx;
}
