"use client";

import { useMemo } from "react";
import { useData } from "@/components/app-shell";
import { useNow } from "@/hooks/use-now";
import { describeEvent, formatWhen, isStale } from "@/lib/format";
import { hourlyBuckets, summariseToday } from "@/lib/stats";
import { ActivityChart } from "@/components/activity-chart";
import { DevicePanel } from "@/components/device-panel";
import { SignalOffIcon } from "@/components/icons";
import { LogTable } from "@/components/log-table";
import { SummaryStrip } from "@/components/summary-strip";

export function Dashboard() {
  const { connection, events, device, userBySlot } = useData();
  const now = useNow();

  const summary = useMemo(() => summariseToday(events, now), [events, now]);
  const buckets = useMemo(() => hourlyBuckets(events, now), [events, now]);

  if (!now) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm text-ink-soft">Loading the access log…</p>
      </main>
    );
  }

  const latest = events[0];
  const latestUser = latest ? userBySlot(latest.slot) : undefined;
  const offline = connection === "offline";
  const quiet = device ? isStale(device.lastSeen, now) : false;
  const stale = offline || quiet;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Device access log</h1>
          <p className="mt-1 text-sm text-ink-soft">Fingerprint attempts on the protected IoT device, as they happen.</p>
        </div>
        <p className="rounded-lg bg-steel px-3 py-2 text-sm text-ink-soft">
          {connection === "online" ? "Connected to the database" : "Connecting to the database"}
        </p>
      </header>

      {stale && (
        <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-stale/30 bg-stale-wash p-4 text-stale">
          <SignalOffIcon className="mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            {offline
              ? "This page has lost its connection to the database. The log will refresh when the connection returns."
              : device
                ? `The device has not reported since ${formatWhen(device.lastSeen, now)}. Attempts made while it is offline are saved on the device and appear here once its Wi-Fi returns.`
                : ""}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[22rem_1fr]">
        <DevicePanel device={device} latest={latest} user={latestUser} stale={stale} now={now} />
        <section aria-label="Today at a glance" className="flex flex-col justify-between gap-8 rounded-2xl border border-line bg-surface p-6">
          <SummaryStrip summary={summary} />
          <ActivityChart buckets={buckets} />
        </section>
      </div>

      <div className="mt-6">
        <LogTable events={events} userBySlot={userBySlot} now={now} />
      </div>

      {/* Announces each new attempt to screen readers. */}
      <p role="status" className="sr-only">
        {latest ? describeEvent(latest, latestUser?.name) : ""}
      </p>
    </main>
  );
}
