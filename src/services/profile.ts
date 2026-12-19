import { fixtures, emulated } from "../environment";
import { empty, decode, type Profile } from "./reader";
export async function openProfile(uid: string) {
  const key = (fixtures ? "briefly:v2:sample:" : "briefly:v2:live:") + uid;
  if (!emulated) {
    let last = localStorage.getItem(key);
    return {
      profile: last === null ? empty() : decode(last),
      async save(p: Profile) {
        const next = JSON.stringify(p);
        if (next === last) return;
        if (localStorage.getItem(key) !== last)
          throw Error("Newer profile detected");
        localStorage.setItem(key, next);
        last = next;
      },
    };
  }
  const { db } = await import("../firebase");
  const { doc, getDocFromServer, runTransaction } =
    await import("@firebase/firestore");
  const ref = doc(db, "profiles", uid);
  let last: string | null =
    (await getDocFromServer(ref)).data()?.payload ?? null;
  const profile = last === null ? empty() : decode(last);
  let queue = Promise.resolve();
  function save(p: Profile) {
    const next = JSON.stringify(p);
    queue = queue.then(async () => {
      if (next === last) return;
      if (new TextEncoder().encode(next).length > 690000)
        throw Error("Storage limit");
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if ((snap.data()?.payload ?? null) !== last)
          throw Error("Newer profile detected");
        tx.set(ref, { payload: next });
      });
      last = next;
    });
    return queue;
  }
  return { profile, save };
}
