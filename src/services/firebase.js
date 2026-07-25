import { initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const cloudConfigured = Object.values(firebaseConfig).every(Boolean);

let auth = null;
let database = null;

if (cloudConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  database = getFirestore(app);
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}

const PILOT_TOKEN_KEY = "steady-path-pilot-token";
const PILOT_USER = {
  uid: "cloud-pilot",
  displayName: "Steady Path member",
  email: null,
  pilot: true,
};

function getPilotToken() {
  return localStorage.getItem(PILOT_TOKEN_KEY);
}

function createPilotToken() {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  localStorage.setItem(PILOT_TOKEN_KEY, token);
  return token;
}

async function pilotRequest(path, options = {}) {
  const token = getPilotToken();
  if (!token) {
    throw new Error("pilot-session-required");
  }
  return fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}

export function observeUser(callback) {
  if (!auth) {
    callback(getPilotToken() ? PILOT_USER : null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signIn() {
  if (!auth) {
    createPilotToken();
    return { user: PILOT_USER };
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}

export async function signOut() {
  if (auth) {
    await firebaseSignOut(auth);
  } else {
    localStorage.removeItem(PILOT_TOKEN_KEY);
  }
}

export async function getIdentityToken() {
  if (auth?.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return getPilotToken();
}

function requireCloud(userId) {
  if (!database || !userId) {
    throw new Error("cloud-not-configured");
  }
}

function safePlanRecord(record) {
  const safeContext = { ...record.context };
  delete safeContext.voiceSummary;
  return {
    ...record,
    context: safeContext,
  };
}

export async function savePlan(userId, record) {
  const safeRecord = safePlanRecord(record);
  if (!database) {
    const response = await pilotRequest("/api/plans", {
      method: "POST",
      body: JSON.stringify({ plan: safeRecord }),
    });
    if (!response.ok) {
      throw new Error("cloud-save-failed");
    }
    const payload = await response.json();
    localStorage.setItem(
      "steady-path-last-plan",
      JSON.stringify(payload.plan),
    );
    return payload.plan;
  }
  requireCloud(userId);
  await setDoc(doc(database, "users", userId, "plans", record.id), safeRecord);
  localStorage.setItem("steady-path-last-plan", JSON.stringify(safeRecord));
  return safeRecord;
}

export async function listPlans(userId) {
  if (!database) {
    const response = await pilotRequest("/api/plans");
    if (!response.ok) {
      throw new Error("cloud-list-failed");
    }
    return (await response.json()).plans;
  }
  requireCloud(userId);
  const plansQuery = query(
    collection(database, "users", userId, "plans"),
    orderBy("updatedAt", "desc"),
  );
  const snapshot = await getDocs(plansQuery);
  return snapshot.docs.map((entry) => entry.data());
}

export async function deletePlan(userId, planId) {
  if (!database) {
    const response = await pilotRequest(
      `/api/plans?id=${encodeURIComponent(planId)}`,
      { method: "DELETE" },
    );
    if (!response.ok) {
      throw new Error("cloud-delete-failed");
    }
  } else {
    requireCloud(userId);
    await deleteDoc(doc(database, "users", userId, "plans", planId));
  }
  const local = localStorage.getItem("steady-path-last-plan");
  if (local) {
    const parsed = JSON.parse(local);
    if (parsed.id === planId) {
      localStorage.removeItem("steady-path-last-plan");
    }
  }
}

export async function saveSummary(userId, summary) {
  if (!database) {
    await pilotRequest("/api/session-summary", {
      method: "POST",
      body: JSON.stringify({ summary }),
    });
    return;
  }
  requireCloud(userId);
  await setDoc(
    doc(database, "users", userId, "summaries", summary.id),
    summary,
  );
}

export function readResiliencePlan() {
  try {
    return JSON.parse(localStorage.getItem("steady-path-last-plan"));
  } catch {
    return null;
  }
}
