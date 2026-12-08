"use client";

import { useEffect, useRef, useState } from "react";
import type { HourBucket } from "@/lib/stats";

const PAD = { top: 8, right: 4, bottom: 24, left: 26 };
const FONT = 12;

const hourLabel = (ts: number) => `${String(new Date(ts).getHours()).padStart(2, "0")}:00`;

/** Width of an element in pixels, kept up to date as it resizes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(480);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function ActivityChart({ buckets }: { buckets: HourBucket[] }) {
  const [ref, W] = useWidth();
  const H = Math.min(240, Math.max(150, Math.round(W * 0.34)));
  const labelEvery = W < 420 ? 8 : 6;
  const total = buckets.reduce((s, b) => s + b.granted + b.denied, 0);
  const peak = Math.max(4, ...buckets.map((b) => b.granted + b.denied));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / buckets.length;
  const barW = slot * 0.68;
  const y = (n: number) => PAD.top + plotH - (n / peak) * plotH;
  const ticks = [0, Math.round(peak / 2), peak];

  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="text-sm font-medium">Activity in the last 24 hours</span>
        <span className="flex items-center gap-4 text-sm text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-granted" aria-hidden /> Granted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-denied" aria-hidden /> Denied
          </span>
        </span>
      </figcaption>

      <div ref={ref}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        height={H}
        role="img"
        aria-label={`Bar chart of attempts per hour. ${total} attempts in the last 24 hours.`}
        className="mt-3 w-full"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1" />
            <text x={PAD.left - 6} y={y(t) + 3.5} textAnchor="end" fontSize={FONT} fill="var(--ink-soft)">
              {t}
            </text>
          </g>
        ))}
        {buckets.map((b, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2;
          const grantedH = (b.granted / peak) * plotH;
          const deniedH = (b.denied / peak) * plotH;
          return (
            <g key={b.start}>
              <title>{`${hourLabel(b.start)}: ${b.granted} granted, ${b.denied} denied`}</title>
              {b.granted > 0 && (
                <rect x={x} y={y(0) - grantedH} width={barW} height={grantedH} rx="1.5" fill="var(--granted)" />
              )}
              {b.denied > 0 && (
                <rect
                  x={x}
                  y={y(0) - grantedH - deniedH}
                  width={barW}
                  height={deniedH}
                  rx="1.5"
                  fill="var(--denied)"
                />
              )}
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={H - 7} textAnchor="middle" fontSize={FONT} fill="var(--ink-soft)">
                  {hourLabel(b.start)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      </div>

      <table className="sr-only">
        <caption>Attempts per hour</caption>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">Granted</th>
            <th scope="col">Denied</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.start}>
              <th scope="row">{hourLabel(b.start)}</th>
              <td>{b.granted}</td>
              <td>{b.denied}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
