import type { AccessEvent, DeviceStatus, EnrolledUser } from "@/lib/types";
import { REASON_LABEL, formatAgo } from "@/lib/format";
import { LockIcon, SignalOffIcon, UnlockIcon } from "./icons";

// How long the ring reacts to a new attempt.
const REACT_MS = 8000;

/** Concentric loops that read as a fingerprint. Some ridges are broken to look like ridge endings. */
function Ridges() {
  const loops = Array.from({ length: 10 }, (_, i) => (i + 1) * 9);
  return (
    <g fill="none" strokeWidth="2.6" strokeLinecap="round">
      {loops.map((r, i) => (
        <path
          key={r}
          d={`M ${100 - r} 200 L ${100 - r} 108 A ${r} ${r * 1.12} 0 0 1 ${100 + r} 108 L ${100 + r} 200`}
          strokeDasharray={i % 4 === 2 ? "120 14 400" : i % 4 === 3 ? "260 12 400" : undefined}
        />
      ))}
      <path d="M 100 112 L 100 150" />
    </g>
  );
}

interface Props {
  device: DeviceStatus | null;
  latest: AccessEvent | undefined;
  user: EnrolledUser | undefined;
  stale: boolean;
  now: number;
}

export function DevicePanel({ device, latest, user, stale, now }: Props) {
  const open = device?.relay === "on" && !stale;
  const recent = latest && now - latest.ts < REACT_MS ? latest : undefined;

  const tone = stale ? "stale" : open ? "granted" : "signal";
  const ringColor = { stale: "text-stale", granted: "text-granted", signal: "text-signal" }[tone];
  const reaction = recent ? (recent.result === "granted" ? "ring-granted" : "ring-denied") : "";
  const flashColor = recent?.result === "denied" ? "text-denied" : ringColor;

  const state = !device ? "Waiting for the device" : stale ? "No signal" : open ? "Access granted" : "Protected";
  const StateIcon = stale ? SignalOffIcon : open ? UnlockIcon : LockIcon;

  return (
    <section aria-labelledby="device-heading" className="rounded-2xl border border-line bg-surface p-6">
      <h2 id="device-heading" className="text-sm font-medium text-ink-soft">
        {device?.name ?? "Protected IoT device"}
      </h2>

      <div className="mt-4 flex flex-col items-center">
        <svg
          viewBox="0 0 200 200"
          role="img"
          aria-label={`Device status: ${state}`}
          className={`size-44 sm:size-52 ${flashColor} transition-colors duration-300`}
        >
          <defs>
            <clipPath id="ring-clip">
              <circle cx="100" cy="100" r="94" />
            </clipPath>
          </defs>
          <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeWidth="3" opacity={0.9} />
          <g
            key={recent?.id ?? "idle"}
            clipPath="url(#ring-clip)"
            stroke="currentColor"
            opacity={stale ? 0.35 : 0.8}
            className={reaction}
            style={{ transformOrigin: "100px 100px" }}
          >
            <Ridges />
          </g>
        </svg>

        <p className="mt-4 flex items-center gap-2 font-display text-3xl font-semibold">
          <StateIcon className={`size-7 ${ringColor}`} />
          {state}
        </p>
        {device && (
          <p className="mt-1 text-sm text-ink-soft">
            {stale ? `Last heard ${formatAgo(device.lastSeen, now)}` : `Reported ${formatAgo(device.lastSeen, now)}`}
          </p>
        )}
      </div>

      <div className="mt-6 border-t border-line pt-4 text-sm">
        <p className="text-ink-soft">Last attempt</p>
        {latest ? (
          <p className="mt-1 font-medium">
            <span className={latest.result === "granted" ? "text-granted" : "text-denied"}>
              {latest.result === "granted" ? "Granted" : "Denied"}
            </span>
            {" · "}
            {latest.result === "granted"
              ? (user?.name ?? `Slot ${latest.slot}`)
              : latest.reason
                ? REASON_LABEL[latest.reason]
                : "Finger not recognised"}
            <span className="font-normal text-ink-soft"> · {formatAgo(latest.ts, now)}</span>
          </p>
        ) : (
          <p className="mt-1 text-ink-soft">No attempts yet. Place an enrolled finger on the sensor to test.</p>
        )}
      </div>
    </section>
  );
}
