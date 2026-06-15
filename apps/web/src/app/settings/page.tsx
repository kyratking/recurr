"use client";
import { useTheme } from "@/theme/theme-provider";
import { ACCENT_IDS, ACCENTS } from "@/theme/accents";

export default function SettingsPage() {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-2xl font-semibold">Settings</h1>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          Appearance
        </h2>
        <button
          onClick={toggleMode}
          className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm"
        >
          {mode === "dark" ? "Switch to light" : "Switch to dark"}
        </button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          Accent
        </h2>
        <div className="flex flex-wrap gap-2">
          {ACCENT_IDS.map((id) => (
            <button
              key={id}
              aria-label={id}
              aria-pressed={id === accent}
              onClick={() => setAccent(id)}
              className="h-8 w-8 rounded-full"
              style={{
                background: ACCENTS[id][mode],
                outline: id === accent ? "2px solid var(--color-text)" : "none",
                outlineOffset: "2px",
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
