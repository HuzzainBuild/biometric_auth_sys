"use client";

import { useMemo, useState } from "react";
import type { AccessEvent, EnrolledUser } from "@/lib/types";
import { REASON_LABEL, formatSeconds, formatWhen } from "@/lib/format";
import { CheckIcon, DownloadIcon, SearchIcon, XIcon } from "./icons";

type Filter = "all" | "granted" | "denied";
const PAGE = 15;

interface Props {
  events: AccessEvent[];
  userBySlot: (slot: number | null) => EnrolledUser | undefined;
  now: number;
}

function personOf(e: AccessEvent, user: EnrolledUser | undefined) {
  if (e.result === "denied") return { name: "Unknown finger", detail: undefined };
  if (user) return { name: user.name, detail: user.role };
  return { name: `Finger slot ${e.slot}`, detail: "Not named yet" };
}

function noteOf(e: AccessEvent) {
  if (e.result === "denied") return e.reason ? REASON_LABEL[e.reason] : "Finger not recognised";
  return e.queued ? "Sent after Wi-Fi returned" : "";
}

function ResultBadge({ result }: { result: AccessEvent["result"] }) {
  const granted = result === "granted";
  const Icon = granted ? CheckIcon : XIcon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${
        granted ? "bg-granted-wash text-granted" : "bg-denied-wash text-denied"
      }`}
    >
      <Icon className="size-4" />
      {granted ? "Granted" : "Denied"}
    </span>
  );
}

function downloadCsv(rows: AccessEvent[], userBySlot: Props["userBySlot"]) {
  const header = ["time", "result", "name", "role", "slot", "score", "response_ms", "reason", "sent_after_offline"];
  const lines = rows.map((e) => {
    const u = userBySlot(e.slot);
    return [
      new Date(e.ts).toISOString(),
      e.result,
      u?.name ?? "",
      u?.role ?? "",
      e.slot ?? "",
      e.score ?? "",
      e.latencyMs ?? "",
      e.reason ?? "",
      e.queued ? "yes" : "",
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(",");
  });
  const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `access-log-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function LogTable({ events, userBySlot, now }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const granted = events.filter((e) => e.result === "granted").length;
    return { all: events.length, granted, denied: events.length - granted };
  }, [events]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (filter !== "all" && e.result !== filter) return false;
      if (!q) return true;
      const p = personOf(e, userBySlot(e.slot));
      return [p.name, p.detail ?? "", noteOf(e)].some((s) => s.toLowerCase().includes(q));
    });
  }, [events, filter, query, userBySlot]);

  const shown = rows.slice(0, limit);
  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "granted", label: "Granted" },
    { id: "denied", label: "Denied" },
  ];

  return (
    <section aria-labelledby="log-heading" className="rounded-2xl border border-line bg-surface">
      <div className="flex flex-col gap-4 border-b border-line p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <h2 id="log-heading" className="font-display text-xl font-semibold">
            Access log
          </h2>
          <p className="mt-0.5 text-sm text-ink-soft">Newest first. Updates as soon as the device reports.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div role="group" aria-label="Filter by result" className="flex rounded-lg border border-line p-0.5">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setLimit(PAGE);
                }}
                className={`min-h-11 flex-1 cursor-pointer whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors sm:min-h-9 ${
                  filter === f.id ? "bg-ink text-white" : "text-ink-soft hover:bg-steel"
                }`}
              >
                {f.label} <span className="opacity-70">{counts[f.id]}</span>
              </button>
            ))}
          </div>

          <label className="relative block">
            <span className="sr-only">Search the log</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
              placeholder="Search name or reason"
              className="min-h-11 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm sm:min-h-9 sm:w-56"
            />
          </label>

          <button
            type="button"
            onClick={() => downloadCsv(rows, userBySlot)}
            disabled={rows.length === 0}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium transition-colors hover:bg-steel disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <DownloadIcon className="size-4" />
            Download CSV
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="p-8 text-center text-sm text-ink-soft">
          {events.length === 0
            ? "No attempts yet. Place an enrolled finger on the sensor and it will appear here."
            : "No attempts match this filter. Clear the search or choose All."}
        </p>
      ) : (
        <>
          {/* Wide screens: table */}
          <table className="hidden w-full text-left text-sm sm:table">
            <thead className="text-ink-soft">
              <tr className="border-b border-line">
                <th scope="col" className="px-6 py-3 font-medium">When</th>
                <th scope="col" className="px-3 py-3 font-medium">Result</th>
                <th scope="col" className="px-3 py-3 font-medium">Person</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Score</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Response</th>
                <th scope="col" className="px-6 py-3 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => {
                const p = personOf(e, userBySlot(e.slot));
                return (
                  <tr key={e.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap px-6 py-3">{formatWhen(e.ts, now)}</td>
                    <td className="px-3 py-3"><ResultBadge result={e.result} /></td>
                    <td className="px-3 py-3">
                      <span className="font-medium">{p.name}</span>
                      {p.detail && <span className="block text-ink-soft">{p.detail}</span>}
                    </td>
                    <td className="px-3 py-3 text-right">{e.score ?? "n/a"}</td>
                    <td className="px-3 py-3 text-right">{formatSeconds(e.latencyMs)}</td>
                    <td className="px-6 py-3 text-ink-soft">{noteOf(e)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Phones: stacked rows */}
          <ul className="divide-y divide-line sm:hidden">
            {shown.map((e) => {
              const p = personOf(e, userBySlot(e.slot));
              const note = noteOf(e);
              return (
                <li key={e.id} className="flex flex-col gap-1.5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <ResultBadge result={e.result} />
                    <span className="text-sm text-ink-soft">{formatWhen(e.ts, now)}</span>
                  </div>
                  <p className="font-medium">
                    {p.name}
                    {p.detail && <span className="font-normal text-ink-soft"> · {p.detail}</span>}
                  </p>
                  <p className="text-sm text-ink-soft">
                    Score {e.score ?? "n/a"} · Response {formatSeconds(e.latencyMs)}
                    {note && ` · ${note}`}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between gap-4 border-t border-line p-4 text-sm sm:px-6">
            <p className="text-ink-soft">
              Showing {shown.length} of {rows.length}
            </p>
            {rows.length > shown.length && (
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE)}
                className="min-h-11 cursor-pointer rounded-lg border border-line px-4 font-medium transition-colors hover:bg-steel sm:min-h-9"
              >
                Show {Math.min(PAGE, rows.length - shown.length)} more
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
