"use client";
import { useState } from "react";
import { searchServices } from "@subtracker/catalog";
import type { CatalogService } from "@subtracker/catalog";

interface ServiceComboboxProps {
  id?: string;
  value: string;
  onChange: (name: string) => void;
  onSelectService: (svc: CatalogService) => void;
}

export function ServiceCombobox({
  id,
  value,
  onChange,
  onSelectService,
}: ServiceComboboxProps) {
  const [open, setOpen] = useState(false);
  const results = value.trim() ? searchServices(value, 6) : [];

  return (
    <div className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-autocomplete="list"
        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
        placeholder="e.g. Netflix"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 120);
        }}
      />
      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
          {results.map((svc) => (
            <li key={svc.id}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-[var(--color-text)] hover:bg-[var(--color-bg)]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelectService(svc);
                  setOpen(false);
                }}
              >
                {svc.name}
                <span className="ml-2 text-xs text-[var(--color-muted)]">
                  {svc.category}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
