// Requires both local emulators. Never resolve a real project or use service credentials.
import { initializeApp, deleteApp } from "@firebase/app";
import {
  getAuth,
  signInAnonymously,
  connectAuthEmulator,
} from "@firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDocFromServer,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from "@firebase/firestore";
import assert from "node:assert/strict";
const projectId = "demo-briefly";
const apps = [];
async function reader() {
  const app = initializeApp(
    { projectId, apiKey: "demo-only" },
    crypto.randomUUID(),
  );
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const { user } = await signInAnonymously(auth);
  return { uid: user.uid, db, ref: (path) => doc(db, path) };
}
const denied = (p) => assert.rejects(p, { code: "permission-denied" });
try {
  const [a, b, c] = await Promise.all([reader(), reader(), reader()]);
  const f = "families/" + crypto.randomUUID();
  const profile = "profiles/" + a.uid;
  await setDoc(a.ref(profile), { payload: "test" });
  await denied(getDocFromServer(b.ref(profile)));
  await denied(setDoc(b.ref(profile), { payload: "forbidden" }));
  await denied(getDocFromServer(a.ref("bookmarks/owner")));
  const create = writeBatch(a.db);
  create.set(a.ref(f), { owner: a.uid });
  create.set(a.ref(f + "/members/" + a.uid), { uid: a.uid });
  await create.commit();
  const path = f + "/articles/story";
  const invite = f + "/invites/" + b.uid;
  const join = () =>
    writeBatch(b.db)
      .set(b.ref(f + "/members/" + b.uid), { uid: b.uid })
      .delete(b.ref(invite))
      .commit();
  await denied(getDocFromServer(c.ref(f)));
  await denied(setDoc(b.ref(f + "/members/" + b.uid), { uid: b.uid }));
  await setDoc(a.ref(invite), { uid: b.uid });
  await denied(getDocFromServer(b.ref(path)));
  await deleteDoc(a.ref(invite));
  await denied(join());
  await setDoc(a.ref(invite), { uid: b.uid });
  await join();
  await denied(setDoc(b.ref(f + "/invites/" + c.uid), { uid: c.uid }));
  const entry = {
    url: "https://example.org/story",
    title: "Test",
    source: "Demo",
    note: "Shared",
    addedBy: b.uid,
    created: serverTimestamp(),
  };
  await denied(setDoc(b.ref(path), { ...entry, url: "javascript:bad" }));
  await denied(setDoc(b.ref(path), { ...entry, addedBy: a.uid }));
  await setDoc(b.ref(path), entry);
  assert.equal((await getDocFromServer(a.ref(path))).data().note, "Shared");
  await denied(getDocFromServer(c.ref(path)));
  await deleteDoc(a.ref(f + "/members/" + b.uid));
  await denied(getDocFromServer(b.ref(path)));
  await denied(join());
  console.log("Emulator authorization checks passed");
} finally {
  await Promise.all(apps.map((app) => deleteApp(app)));
}
