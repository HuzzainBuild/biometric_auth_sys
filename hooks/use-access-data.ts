"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { limitToLast, off, onValue, orderByChild, query, ref, set } from "firebase/database";
import { getDb } from "@/lib/firebase";
import type {
  AccessEvent,
  ConnectionState,
  DeviceStatus,
  EnrolledUser,
} from "@/lib/types";

const DEVICE_ID = process.env.NEXT_PUBLIC_DEVICE_ID ?? "iot-01";
const MAX_EVENTS = 300;

export interface AccessData {
  connection: ConnectionState;
  /** Newest first. */
  events: AccessEvent[];
  users: EnrolledUser[];
  device: DeviceStatus | null;
  /** Looks up an enrolled person by R307 template slot. */
  userBySlot: (slot: number | null) => EnrolledUser | undefined;
  /** Creates or updates the person for a fingerprint slot. */
  saveUser: (user: EnrolledUser) => Promise<void>;
}

type RawEvent = Omit<AccessEvent, "id">;

/** Pass enabled=false until the administrator has signed in, so nothing is read early. */
export function useAccessData(enabled = true): AccessData {
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [events, setEvents] = useState<AccessEvent[]>([]);
  const [users, setUsers] = useState<EnrolledUser[]>([]);
  const [device, setDevice] = useState<DeviceStatus | null>(null);

  useEffect(() => {
    if (!enabled) return;
    return subscribeLive(setConnection, setEvents, setUsers, setDevice);
  }, [enabled]);

  const bySlot = useMemo(() => new Map(users.map((u) => [u.slot, u])), [users]);

  const saveUser = useCallback(
    async (user: EnrolledUser) => {
      const db = getDb();
      if (!db) return;
      const { slot, ...record } = user;
      await set(ref(db, `users/${slot}`), record);
    },
    [],
  );

  return {
    connection,
    events,
    users,
    device,
    userBySlot: (slot) => (slot == null ? undefined : bySlot.get(slot)),
    saveUser,
  };
}

type Setters = [
  (c: ConnectionState) => void,
  (e: AccessEvent[]) => void,
  (u: EnrolledUser[]) => void,
  (d: DeviceStatus | null) => void,
];

function subscribeLive(...[setConnection, setEvents, setUsers, setDevice]: Setters) {
  const db = getDb();
  if (!db) return;

  const connRef = ref(db, ".info/connected");
  const eventsQuery = query(ref(db, "events"), orderByChild("ts"), limitToLast(MAX_EVENTS));
  const usersRef = ref(db, "users");
  const deviceRef = ref(db, `devices/${DEVICE_ID}`);

  onValue(connRef, (snap) => setConnection(snap.val() === true ? "online" : "offline"));

  onValue(eventsQuery, (snap) => {
    const list: AccessEvent[] = [];
    snap.forEach((child) => {
      list.push({ ...(child.val() as RawEvent), id: child.key });
    });
    setEvents(list.sort((a, b) => b.ts - a.ts));
  });

  onValue(usersRef, (snap) => {
    const val = (snap.val() ?? {}) as Record<string, Omit<EnrolledUser, "slot">>;
    setUsers(
      Object.entries(val)
        .map(([slot, u]) => ({ ...u, slot: Number(slot) }))
        .sort((a, b) => a.slot - b.slot),
    );
  });

  onValue(deviceRef, (snap) => {
    const val = snap.val() as Omit<DeviceStatus, "deviceId"> | null;
    setDevice(val ? { ...val, deviceId: DEVICE_ID } : null);
  });

  return () => {
    off(connRef);
    off(eventsQuery);
    off(usersRef);
    off(deviceRef);
  };
}
