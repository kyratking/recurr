"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  ACCENTS,
  DEFAULT_ACCENT,
  isAccentId,
  type AccentId,
  type ThemeMode,
} from "./accents";

interface ThemeContextValue {
  mode: ThemeMode;
  accent: AccentId;
  toggleMode: () => void;
  setAccent: (id: AccentId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function initialMode(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem("recurr.theme");
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function initialAccent(): AccentId {
  if (typeof window === "undefined") return DEFAULT_ACCENT;
  const stored = localStorage.getItem("recurr.accent");
  return stored && isAccentId(stored) ? stored : DEFAULT_ACCENT;
}

function apply(mode: ThemeMode, accent: AccentId): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", mode);
  el.setAttribute("data-accent", accent);
  el.style.setProperty("--accent", ACCENTS[accent][mode]);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [accent, setAccentState] = useState<AccentId>(initialAccent);

  useEffect(() => {
    apply(mode, accent);
  }, [mode, accent]);

  const toggleMode = useCallback(() => {
    setMode((m) => {
      const next = m === "dark" ? "light" : "dark";
      localStorage.setItem("recurr.theme", next);
      return next;
    });
  }, []);

  const setAccent = useCallback((id: AccentId) => {
    localStorage.setItem("recurr.accent", id);
    setAccentState(id);
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, accent, toggleMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
