"use client";

import { createContext, useContext, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccessData, type AccessData } from "@/hooks/use-access-data";
import { useAuth, type AuthState } from "@/hooks/use-auth";

const DataContext = createContext<AccessData | null>(null);
const AuthContext = createContext<AuthState | null>(null);

/** Shared data for every page, so the database is read once. */
export function useData(): AccessData {
  const value = useContext(DataContext);
  if (!value) throw new Error("useData must be used inside AppShell");
  return value;
}

const NAV = [
  { href: "/", label: "Access log" },
  { href: "/users", label: "Accounts" },
];

function Centered({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">{children}</main>;
}

function SignIn({ auth }: { auth: AuthState }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void auth.signIn(email, password);
  };
  const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
  return (
    <Centered>
      <h1 className="font-display text-3xl font-semibold">Device access log</h1>
      <p className="mt-1 text-sm text-ink-soft">Sign in with your administrator account.</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <label className="text-sm font-medium">
          Email
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="text-sm font-medium">
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        {auth.error && (
          <p role="alert" className="rounded-lg bg-denied-wash px-3 py-2 text-sm text-denied">
            {auth.error}
          </p>
        )}
        <button
          type="submit"
          disabled={auth.busy}
          className="min-h-11 cursor-pointer rounded-lg bg-ink px-4 font-medium text-white transition-colors hover:bg-signal disabled:cursor-wait disabled:opacity-60"
        >
          {auth.busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </Centered>
  );
}

function NotAdmin({ auth }: { auth: AuthState }) {
  return (
    <Centered>
      <h1 className="font-display text-3xl font-semibold">Not an administrator</h1>
      <p className="mt-2 text-sm text-ink-soft">
        {auth.email} is signed in, but this account has not been given access to the device log.
        Ask the project owner to add this ID under <code>admins</code> in the database:
      </p>
      <p className="mt-3 break-all rounded-lg bg-steel px-3 py-2 font-mono text-sm">{auth.uid}</p>
      <button
        type="button"
        onClick={() => void auth.signOut()}
        className="mt-6 min-h-11 cursor-pointer self-start rounded-lg border border-line px-4 font-medium transition-colors hover:bg-steel"
      >
        Sign out
      </button>
    </Centered>
  );
}


export function RequireAdmin({ children }: { children: ReactNode }) {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("RequireAdmin must be used inside AppShell");

  if (auth.status === "loading") {
    return (
      <Centered>
        <p className="text-sm text-ink-soft">Checking sign-in…</p>
      </Centered>
    );
  }
  if (auth.status === "signed-out") return <SignIn auth={auth} />;
  if (auth.status === "not-admin") return <NotAdmin auth={auth} />;
  return children;
}

export function AppShell({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const data = useAccessData(auth.status === "admin");
  const pathname = usePathname();

  return (
    <AuthContext.Provider value={auth}>
      <DataContext.Provider value={data}>
        {auth.status === "admin" && (
          <nav aria-label="Main" className="border-b border-line bg-surface">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
              <ul className="flex">
                {NAV.map((item) => {
                  const current = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={current ? "page" : undefined}
                        className={`flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors ${
                          current ? "border-signal text-ink" : "border-transparent text-ink-soft hover:text-ink"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {auth.email && (
                <button
                  type="button"
                  onClick={() => void auth.signOut()}
                  className="min-h-11 cursor-pointer px-2 text-sm font-medium text-ink-soft transition-colors hover:text-denied"
                >
                  Sign out
                </button>
              )}
            </div>
          </nav>
        )}
        {children}
      </DataContext.Provider>
    </AuthContext.Provider>
  );
}
