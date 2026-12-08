"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useData } from "@/components/app-shell";
import { CheckIcon } from "@/components/icons";
import { useNow } from "@/hooks/use-now";
import { formatWhen } from "@/lib/format";
import type { EnrolledUser } from "@/lib/types";

const ROLES = ["Student", "Project supervisor", "Administrator"];

const MAX_SLOT = 1000; // the R307 holds up to 1000 templates in this setup

type Draft = {
  slot: string;
  name: string;
  role: string;
  active: boolean;
  isNew: boolean;
  enrolledAt: number;
};

const input =
  "mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base disabled:bg-steel";

function AccountForm({
  draft,
  taken,
  onSave,
  onCancel,
}: {
  draft: Draft;
  taken: Set<number>;
  onSave: (u: EnrolledUser) => Promise<void>;
  onCancel: () => void;
}) {
  const [d, setD] = useState(draft);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const slot = Number(d.slot);
    if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SLOT)
      return setError(
        `Slot must be a whole number from 1 to ${MAX_SLOT}.`,
      );
    if (d.isNew && taken.has(slot))
      return setError(
        `Slot ${slot} already has a name. Edit that person instead.`,
      );
    if (!d.name.trim()) return setError("Enter the person's name.");
    setBusy(true);
    setError(null);
    try {
      await onSave({
        slot,
        name: d.name.trim(),
        role: d.role.trim() || "Not set",
        active: d.active,
        enrolledAt: d.enrolledAt,
      });
    } catch {
      setError("Could not save. Check the connection and try again.");
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-signal/40 bg-surface p-4 sm:p-6"
    >
      <h2 className="font-display text-xl font-semibold">
        {d.isNew ? "Name a finger" : "Edit person"}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-[8rem_1fr_1fr]">
        <label className="text-sm font-medium">
          Sensor slot
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_SLOT}
            required
            disabled={!d.isNew}
            value={d.slot}
            onChange={(e) => setD({ ...d, slot: e.target.value })}
            className={input}
          />
        </label>
        <label className="text-sm font-medium">
          Name
          <input
            autoFocus
            required
            autoComplete="off"
            value={d.name}
            onChange={(e) => setD({ ...d, name: e.target.value })}
            className={input}
          />
        </label>
        <label className="text-sm font-medium">
          Role
          <input
            list="roles"
            autoComplete="off"
            value={d.role}
            onChange={(e) => setD({ ...d, role: e.target.value })}
            className={input}
          />
          <datalist id="roles">
            {ROLES.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </label>
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={d.active}
          onChange={(e) => setD({ ...d, active: e.target.checked })}
          className="size-5"
        />
        Allowed to access the device
      </label>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-denied-wash px-3 py-2 text-sm text-denied"
        >
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 cursor-pointer rounded-lg bg-ink px-5 font-medium text-white transition-colors hover:bg-signal disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save person"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 cursor-pointer rounded-lg border border-line px-5 font-medium transition-colors hover:bg-steel"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function PeoplePage() {
  const { users, events, saveUser } = useData();
  const now = useNow();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState("");

  const taken = useMemo(
    () => new Set(users.map((u) => u.slot)),
    [users],
  );
  const lastGranted = useMemo(() => {
    const m = new Map<number, number>();
    for (const e of events)
      if (e.result === "granted" && e.slot != null && !m.has(e.slot))
        m.set(e.slot, e.ts);
    return m;
  }, [events]);
  const unnamed = useMemo(
    () =>
      [
        ...new Set(
          events
            .filter((e) => e.slot != null && !taken.has(e.slot))
            .map((e) => e.slot as number),
        ),
      ].sort((a, b) => a - b),
    [events, taken],
  );

  const open = (partial: Partial<Draft> & { isNew: boolean }) =>
    setDraft({
      slot: "",
      name: "",
      role: "",
      active: true,
      enrolledAt: Date.now(),
      ...partial,
    });

  const save = async (u: EnrolledUser) => {
    await saveUser(u);
    setSaved(`Saved ${u.name}`);
    setDraft(null);
  };

  if (!now) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            Accounts
          </h1>
          <p className="mt-1 max-w-prose text-sm text-ink-soft">
            Fingers are enrolled on the device itself. Name each
            finger here so the log shows who it belongs to.
          </p>
        </div>
        {!draft && (
          <button
            type="button"
            onClick={() => open({ isNew: true })}
            className="min-h-11 cursor-pointer rounded-lg bg-ink px-5 font-medium text-white transition-colors hover:bg-signal"
          >
            Name a finger
          </button>
        )}
      </header>

      {draft && (
        <div className="mt-6">
          <AccountForm
            key={`${draft.isNew}-${draft.slot}`}
            draft={draft}
            taken={taken}
            onSave={save}
            onCancel={() => setDraft(null)}
          />
        </div>
      )}

      {unnamed.length > 0 && (
        <section
          aria-labelledby="unnamed-heading"
          className="mt-6 rounded-2xl border border-stale/30 bg-stale-wash p-4 text-stale sm:p-6"
        >
          <h2
            id="unnamed-heading"
            className="font-display text-lg font-semibold"
          >
            Fingers without a name
          </h2>
          <p className="mt-1 text-sm">
            The device has accepted these slots, but the log can only
            show the slot number.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {unnamed.map((slot) => (
              <li key={slot}>
                <button
                  type="button"
                  onClick={() =>
                    open({ isNew: true, slot: String(slot) })
                  }
                  className="min-h-11 cursor-pointer rounded-lg border border-stale/40 bg-surface px-4 text-sm font-medium transition-colors hover:bg-steel"
                >
                  Name slot {slot}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        aria-labelledby="people-heading"
        className="mt-6 rounded-2xl border border-line bg-surface"
      >
        <h2
          id="people-heading"
          className="border-b border-line p-4 font-display text-xl font-semibold sm:px-6"
        >
          Enrolled people{" "}
          <span className="text-base font-normal text-ink-soft">
            {users.length}
          </span>
        </h2>
        {users.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-soft">
            No one is named yet. Enrol a finger on the device, then
            choose Name a finger.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((u) => {
              const last = lastGranted.get(u.slot);
              return (
                <li
                  key={u.slot}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 p-4 sm:px-6"
                >
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-sm text-ink-soft">
                      {u.role} · Slot {u.slot}
                    </p>
                  </div>
                  <p className="basis-40 text-sm text-ink-soft">
                    {last
                      ? `Last in ${formatWhen(last, now)}`
                      : "No entry recorded"}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${
                      u.active
                        ? "bg-granted-wash text-granted"
                        : "bg-steel text-ink-soft"
                    }`}
                  >
                    {u.active && <CheckIcon className="size-4" />}
                    {u.active ? "Allowed" : "Blocked"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      open({
                        isNew: false,
                        slot: String(u.slot),
                        name: u.name,
                        role: u.role,
                        active: u.active,
                        enrolledAt: u.enrolledAt,
                      })
                    }
                    aria-label={`Edit ${u.name}`}
                    className="min-h-11 cursor-pointer rounded-lg border border-line px-4 text-sm font-medium transition-colors hover:bg-steel"
                  >
                    Edit
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p role="status" className="sr-only">
        {saved}
      </p>
    </main>
  );
}
