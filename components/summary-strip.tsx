import type { Summary } from "@/lib/stats";
import { formatSeconds } from "@/lib/format";

export function SummaryStrip({ summary }: { summary: Summary }) {
  const share = Math.round(summary.deniedShare * 100);
  const items = [
    { label: "Attempts today", value: String(summary.attempts), tone: "" },
    { label: "Granted", value: String(summary.granted), tone: "text-granted" },
    {
      label: "Denied",
      value: String(summary.denied),
      note: summary.attempts ? `${share}% of attempts` : undefined,
      tone: summary.denied ? "text-denied" : "",
    },
    { label: "Average response", value: formatSeconds(summary.avgLatencyMs ?? undefined), tone: "" },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line">
      {items.map((item, i) => (
        <div key={item.label} className={i > 0 ? "sm:pl-6" : ""}>
          <dt className="text-sm text-ink-soft">{item.label}</dt>
          <dd className={`mt-1 font-display text-4xl font-semibold ${item.tone}`}>{item.value}</dd>
          {item.note && <dd className="text-sm text-ink-soft">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
