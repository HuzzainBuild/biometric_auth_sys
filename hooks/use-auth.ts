"use client";

import { useCallback, useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut as fbSignOut, type User } from "firebase/auth";
import { onValue, ref } from "firebase/database";
import { getAuthClient, getDb, isFirebaseConfigured } from "@/lib/firebase";

export type AuthStatus = "unconfigured" | "loading" | "signed-out" | "not-admin" | "admin";

export interface AuthState {
  status: AuthStatus;
  email: string | null;
  uid: string | null;
  error: string | null;
  busy: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

function messageFor(err: unknown) {
  const code = err instanceof FirebaseError ? err.code : "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "The email or password is not correct.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes, then try again.";
  if (code === "auth/network-request-failed") return "Cannot reach the sign-in service. Check your connection.";
  return "Could not sign in. Try again.";
}

/**
 *  Only accounts listed at /admins/{uid} may read the log or edit people.
 */
export function useAuth(): AuthState {
 
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [adminFlag, setAdminFlag] = useState<{ uid: string; value: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const auth = getAuthClient();
    if (!auth) return;
    return onAuthStateChanged(auth, setUser);
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    const db = getDb();
    if (!db || !uid) return;
    return onValue(
      ref(db, `admins/${uid}`),
      (snap) => setAdminFlag({ uid, value: snap.val() === true }),
      () => setAdminFlag({ uid, value: false }),
    );
  }, [uid]);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = getAuthClient();
    if (!auth) return;
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const auth = getAuthClient();
    if (auth) await fbSignOut(auth);
  }, []);

  if (!isFirebaseConfigured) {
    return { status: "unconfigured", email: null, uid: null, error: null, busy: false, signIn, signOut };
  }

  let status: AuthStatus;
  if (user === undefined) status = "loading";
  else if (user === null) status = "signed-out";
  else if (adminFlag?.uid !== user.uid) status = "loading";
  else status = adminFlag.value ? "admin" : "not-admin";

  return { status, email: user?.email ?? null, uid: user?.uid ?? null, error, busy, signIn, signOut };
}
