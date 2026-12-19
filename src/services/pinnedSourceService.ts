// src/services/pinnedSourceService.ts
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import type { UserPrefsDoc } from "./presetService";

function ref() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  return doc(db, "userPrefs", uid);
}

export async function loadPinnedSources(): Promise<string[]> {
  try {
    const snap = await getDoc(ref());
    if (!snap.exists()) return [];
    const data = snap.data() as UserPrefsDoc;
    return data.pinnedSources ?? [];
  } catch (e) {
    console.error("loadPinnedSources Firestore error", e);
    throw e;
  }
}

export async function savePinnedSources(domains: string[]): Promise<void> {
  try {
    const payload: UserPrefsDoc = {
      pinnedSources: domains,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref(), payload, { merge: true });
  } catch (e) {
    console.error("savePinnedSources Firestore error", e);
    throw e;
  }
}
