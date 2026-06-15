"use client";
import { useState } from "react";

/** A small "i" button that toggles a short help tooltip. Click/keyboard
 *  friendly (works on touch, unlike a hover-only title). */
export function InfoHint({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-[var(--color-border)] text-[10px] font-semibold leading-none text-[var(--color-muted)] hover:text-[var(--color-text)]"
      >
        i
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-6 top-0 z-10 w-64 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-normal leading-snug text-[var(--color-text)] shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  );
}
