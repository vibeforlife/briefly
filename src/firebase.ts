import { initializeApp } from "@firebase/app";
import { connectAuthEmulator, getAuth } from "@firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "@firebase/firestore";

// No fallback to deployed services, even when a local emulator is down.
const app = initializeApp({
  projectId: "demo-briefly",
  apiKey: "demo-only",
  authDomain: "localhost",
});
export const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
export const db = getFirestore(app);
connectFirestoreEmulator(db, "127.0.0.1", 8080);
