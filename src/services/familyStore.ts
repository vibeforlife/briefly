import { fixtures, emulated } from "../environment";
import { change, type Entry, type Action, type Family } from "./family";
export async function family(
  uid: string,
  id: string,
  action: Action | "create",
  target = "",
  item?: Entry,
): Promise<Family> {
  if (!/^[\w-]{1,128}$/.test(id)) throw Error("Enter a family ID");
  const initial = { owner: uid, members: [uid], invites: [], items: [] };
  if (!emulated) {
    const key = (fixtures ? "demo-family:" : "local-family:") + id;
    const previous = localStorage.getItem(key);
    if (action === "create" && previous) throw Error("Already exists");
    if (action !== "create" && !previous) throw Error("Family unavailable");
    const next =
      action === "create"
        ? initial
        : change(JSON.parse(previous!), uid, action, target, item);
    if (action !== "open") localStorage.setItem(key, JSON.stringify(next));
    return next.owner === uid ? next : { ...next, invites: [] };
  }
  const { db } = await import("../firebase");
  const {
    collection,
    doc,
    writeBatch,
    serverTimestamp,
    getDocFromServer,
    getDocsFromServer,
    deleteDoc,
    setDoc,
  } = await import("@firebase/firestore");
  const root = doc(db, "families", id);
  const batch = writeBatch(db);
  const member = doc(root, "members", uid);
  if (action === "create" || action === "accept") {
    if (action === "create") batch.set(root, { owner: uid });
    else batch.delete(doc(root, "invites", uid));
    batch.set(member, { uid });
    await batch.commit();
  }
  if (action === "invite")
    await setDoc(doc(root, "invites", target), { uid: target });
  if (action === "remove" || action === "revoke" || action === "unshare")
    await deleteDoc(
      doc(
        root,
        action === "remove"
          ? "members"
          : action === "revoke"
            ? "invites"
            : "articles",
        target,
      ),
    );
  if (action === "share" && item) {
    const { url, title, source, note } = item;
    await setDoc(doc(root, "articles", item.id), {
      url,
      title,
      source,
      note,
      addedBy: uid,
      created: serverTimestamp(),
    });
  }
  const owner = (await getDocFromServer(root)).data()?.owner;
  const ids = async (name: string) =>
    (await getDocsFromServer(collection(root, name))).docs.map((d) => d.id);
  const items = (
    await getDocsFromServer(collection(root, "articles"))
  ).docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      url: String(v.url),
      title: String(v.title),
      source: String(v.source),
      note: String(v.note),
      addedBy: String(v.addedBy),
      created: v.created.toMillis(),
    };
  });
  return {
    owner,
    members: await ids("members"),
    invites: owner === uid ? await ids("invites") : [],
    items,
  };
}
