import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";


const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};


export const isFirebaseConfigured = Boolean(config.databaseURL && config.projectId);

let app: FirebaseApp | null = null;

export function getDb(): Database | null {
  if (!isFirebaseConfigured) return null;
  app ??= getApps()[0] ?? initializeApp(config);
  return getDatabase(app);
}

export function getAuthClient(): Auth | null {
  if (!isFirebaseConfigured) return null;
  app ??= getApps()[0] ?? initializeApp(config);
  return getAuth(app);
}
