import type { AccessEvent, DenyReason } from "./types";

export const REASON_LABEL: Record<DenyReason, string> = {
  no_match: "Finger not recognised",
  low_score: "Match too weak",
  sensor_error: "Sensor could not read the finger",
  timeout: "No finger placed in time",
};


export const STALE_AFTER_MS = 90_000;

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const shortDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};


export function formatWhen(ts: number, now: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000);
  const day = days <= 0 ? "Today" : days === 1 ? "Yesterday" : shortDate.format(ts);
  return `${day}, ${clock.format(ts)}`;
}


export function formatAgo(ts: number, now: number): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s} s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

export function formatSeconds(ms: number | undefined): string {
  return ms == null ? "n/a" : `${(ms / 1000).toFixed(1)} s`;
}

export function isStale(lastSeen: number | undefined, now: number): boolean {
  return lastSeen == null || now - lastSeen > STALE_AFTER_MS;
}


export function describeEvent(e: AccessEvent, name: string | undefined): string {
  if (e.result === "granted") return `Access granted to ${name ?? `finger slot ${e.slot}`}`;
  return `Access denied. ${e.reason ? REASON_LABEL[e.reason] : "Finger not recognised"}`;
}
