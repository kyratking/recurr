// apps/web/src/theme/accents.ts

/** An accent with a dedicated shade for each mode so contrast holds in both. */
export interface Accent {
  light: string;
  dark: string;
}

export const ACCENTS = {
  violet: { light: "#7c3aed", dark: "#a78bfa" },
  indigo: { light: "#4f46e5", dark: "#818cf8" },
  blue: { light: "#2563eb", dark: "#60a5fa" },
  cyan: { light: "#0e7490", dark: "#22d3ee" },
  teal: { light: "#0d9488", dark: "#2dd4bf" },
  emerald: { light: "#059669", dark: "#34d399" },
  lime: { light: "#4d7c0f", dark: "#a3e635" },
  amber: { light: "#b45309", dark: "#fbbf24" },
  orange: { light: "#ea580c", dark: "#fb923c" },
  rose: { light: "#e11d48", dark: "#fb7185" },
  pink: { light: "#db2777", dark: "#f472b6" },
  fuchsia: { light: "#c026d3", dark: "#e879f9" },
  slate: { light: "#475569", dark: "#94a3b8" },
} as const satisfies Record<string, Accent>;

export type AccentId = keyof typeof ACCENTS;

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

export const DEFAULT_ACCENT: AccentId = "violet";

export type ThemeMode = "light" | "dark";

export function isAccentId(value: string): value is AccentId {
  return value in ACCENTS;
}
