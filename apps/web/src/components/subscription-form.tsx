"use client";
import { useState } from "react";
import type {
  NewSubscription,
  Subscription,
  SubscriptionStatus,
  IntervalUnit,
} from "@subtracker/store";
import { getRepo } from "@/data/db";
import { CURRENCIES } from "@/lib/currencies";
import { STATUSES, statusLabel } from "@/lib/status";
import { ServiceCombobox } from "./service-combobox";
import { InfoHint } from "./info-hint";

const UNITS: IntervalUnit[] = ["day", "week", "month", "year"];

interface SubscriptionFormProps {
  initial?: Subscription;
  onSaved: () => void;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SubscriptionForm({ initial, onSaved }: SubscriptionFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [serviceId, setServiceId] = useState(initial?.serviceId ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [cost, setCost] = useState(initial ? String(initial.cost) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>(
    initial?.intervalUnit ?? "month",
  );
  const [intervalCount, setIntervalCount] = useState(
    initial ? String(initial.intervalCount) : "1",
  );
  const [anchorDate, setAnchorDate] = useState(initial?.anchorDate ?? today());
  const [status, setStatus] = useState<SubscriptionStatus>(
    initial?.status ?? "active",
  );
  const [trialEndDate, setTrialEndDate] = useState(initial?.trialEndDate ?? "");
  const [paymentLabel, setPaymentLabel] = useState(initial?.paymentLabel ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [reminderEnabled, setReminderEnabled] = useState(
    initial?.reminderConfig.enabled ?? false,
  );
  const [reminderDays, setReminderDays] = useState(
    initial ? String(initial.reminderConfig.daysBefore) : "3",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload: NewSubscription = {
      name: name.trim(),
      serviceId: serviceId || undefined,
      category: category.trim(),
      cost: Number(cost),
      currency,
      intervalUnit,
      intervalCount: Number(intervalCount),
      anchorDate,
      status,
      trialEndDate: trialEndDate || undefined,
      paymentLabel: paymentLabel.trim() || undefined,
      notes: notes.trim() || undefined,
      reminderConfig: {
        enabled: reminderEnabled,
        daysBefore: Number(reminderDays),
      },
    };
    try {
      if (initial) {
        await getRepo().update(initial.id, payload);
      } else {
        await getRepo().create(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const field = "mb-4 flex flex-col gap-1";
  const inputCls =
    "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]";
  const labelCls = "text-sm font-medium text-[var(--color-muted)]";

  return (
    <form onSubmit={handleSubmit} className="max-w-lg">
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500"
        >
          {error}
        </p>
      )}

      <div className={field}>
        <label className={labelCls} htmlFor="name">
          Name
        </label>
        <ServiceCombobox
          id="name"
          value={name}
          onChange={(v) => {
            setName(v);
            setServiceId("");
          }}
          onSelectService={(svc) => {
            setName(svc.name);
            setCategory(svc.category);
            setServiceId(svc.id);
          }}
        />
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="category">
          Category
        </label>
        <input
          id="category"
          className={inputCls}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="cost">
            Cost
          </label>
          <input
            id="cost"
            type="number"
            min="0"
            step="0.01"
            className={inputCls}
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="currency">
            Currency
          </label>
          <select
            id="currency"
            className={inputCls}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="intervalCount">
            Every
          </label>
          <input
            id="intervalCount"
            type="number"
            min="1"
            className={inputCls}
            value={intervalCount}
            onChange={(e) => setIntervalCount(e.target.value)}
          />
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="intervalUnit">
            Unit
          </label>
          <select
            id="intervalUnit"
            className={inputCls}
            value={intervalUnit}
            onChange={(e) => setIntervalUnit(e.target.value as IntervalUnit)}
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={field}>
        <div className="flex items-center gap-1.5">
          <label className={labelCls} htmlFor="anchorDate">
            Anchor date
          </label>
          <InfoHint
            label="What is the anchor date?"
            text="The day you're billed — charges repeat from this date (e.g. the 15th every month). What matters is the day, not that it's the start; a past date is fine, and your next charge is calculated automatically."
          />
        </div>
        <input
          id="anchorDate"
          type="date"
          className={inputCls}
          value={anchorDate}
          onChange={(e) => setAnchorDate(e.target.value)}
        />
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="status">
            Status
          </label>
          <select
            id="status"
            className={inputCls}
            value={status}
            onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="trialEndDate">
            Trial ends (optional)
          </label>
          <input
            id="trialEndDate"
            type="date"
            className={inputCls}
            value={trialEndDate}
            onChange={(e) => setTrialEndDate(e.target.value)}
          />
        </div>
      </div>

      <div className={field}>
        <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
          <input
            type="checkbox"
            checked={reminderEnabled}
            onChange={(e) => setReminderEnabled(e.target.checked)}
          />
          Remind me before renewal
        </label>
        {reminderEnabled && (
          <div className="mt-2 flex items-center gap-2">
            <input
              aria-label="Days before"
              type="number"
              min="0"
              className={inputCls + " w-20"}
              value={reminderDays}
              onChange={(e) => setReminderDays(e.target.value)}
            />
            <span className="text-sm text-[var(--color-muted)]">
              days before
            </span>
          </div>
        )}
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="paymentLabel">
          Payment label (optional)
        </label>
        <input
          id="paymentLabel"
          className={inputCls}
          placeholder="e.g. Visa ••1234"
          value={paymentLabel}
          onChange={(e) => setPaymentLabel(e.target.value)}
        />
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="notes">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          className={inputCls}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-[var(--color-accent)] px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
