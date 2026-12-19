// src/services/bookmarkService.ts
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import type { NewsArticle } from "./newsApiService";

export type BookmarkDoc = {
  articles: NewsArticle[];
  updatedAt?: string;
};

function ref() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  return doc(db, "bookmarks", uid);
}

export async function loadBookmarks(): Promise<NewsArticle[]> {
  try {
    const snap = await getDoc(ref());
    if (!snap.exists()) return [];
    const data = snap.data() as BookmarkDoc;
    return data.articles ?? [];
  } catch (e) {
    console.error("loadBookmarks Firestore error", e);
    throw e;
  }
}

export async function saveBookmarks(articles: NewsArticle[]): Promise<void> {
  try {
    const payload: BookmarkDoc = {
      articles,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref(), payload, { merge: true });
  } catch (e) {
    console.error("saveBookmarks Firestore error", e);
    throw e;
  }
}
