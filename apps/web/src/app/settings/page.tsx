"use client";
import { useTheme } from "@/theme/theme-provider";
import { ACCENT_IDS, ACCENTS } from "@/theme/accents";
import { useBaseCurrency } from "@/data/use-base-currency";
import { CURRENCIES } from "@/lib/currencies";

export default function SettingsPage() {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  const [base, setBase] = useBaseCurrency();
  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-2xl font-bold">Settings</h1>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
          Base currency
        </h2>
        <select
          aria-label="Base currency"
          value={base}
          onChange={(e) => setBase(e.target.value)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
      </section>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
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
        <h2 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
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
