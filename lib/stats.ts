import type { AccessEvent } from "./types";

export interface Summary {
  attempts: number;
  granted: number;
  denied: number;
  deniedShare: number; // 0 to 1
  avgLatencyMs: number | null;
}

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Totals for the current calendar day. */
export function summariseToday(events: AccessEvent[], now: number): Summary {
  const from = startOfDay(now);
  const today = events.filter((e) => e.ts >= from);
  const granted = today.filter((e) => e.result === "granted").length;
  const timed = today.filter((e) => e.latencyMs != null);
  const avgLatencyMs = timed.length
    ? timed.reduce((sum, e) => sum + (e.latencyMs ?? 0), 0) / timed.length
    : null;
  return {
    attempts: today.length,
    granted,
    denied: today.length - granted,
    deniedShare: today.length ? (today.length - granted) / today.length : 0,
    avgLatencyMs,
  };
}

export interface HourBucket {
  start: number; 
  granted: number;
  denied: number;
}

/** The last 24 whole hours, oldest first */
export function hourlyBuckets(events: AccessEvent[], now: number): HourBucket[] {
  const hour = 3_600_000;
  const currentStart = Math.floor(now / hour) * hour;
  const buckets: HourBucket[] = Array.from({ length: 24 }, (_, i) => ({
    start: currentStart - (23 - i) * hour,
    granted: 0,
    denied: 0,
  }));
  for (const e of events) {
    const index = Math.floor((e.ts - buckets[0].start) / hour);
    if (index < 0 || index > 23) continue;
    if (e.result === "granted") buckets[index].granted += 1;
    else buckets[index].denied += 1;
  }
  return buckets;
}
