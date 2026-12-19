import { canonicalUrl } from "../../shared/news";
export type Entry = {
  id: string;
  url: string;
  title: string;
  source: string;
  addedBy: string;
  note: string;
  created: number;
};
export type Family = {
  owner: string;
  members: string[];
  invites: string[];
  items: Entry[];
};
export type Action =
  "open" | "invite" | "revoke" | "accept" | "remove" | "share" | "unshare";
export function change(
  f: Family,
  uid: string,
  action: Action,
  target: string,
  item?: Entry,
) {
  const admin = f.owner === uid;
  const member = f.members.includes(uid);
  const denied = () => {
    throw Error("Access denied. Check your invitation and family ID.");
  };
  if (!uid || uid === "owner" || (!member && action !== "accept"))
    return denied();
  const next = structuredClone(f);
  switch (action) {
    case "invite":
      if (
        !admin ||
        !/^[-\w]{1,128}$/.test(target) ||
        f.members.includes(target) ||
        f.invites.includes(target)
      )
        return denied();
      next.invites.push(target);
      break;
    case "accept":
      if (!f.invites.includes(uid) || member) return denied();
      next.members.push(uid);
      next.invites = next.invites.filter((id) => id !== uid);
      break;
    case "revoke":
      if (!admin) return denied();
      next.invites = next.invites.filter((id) => id !== target);
      break;
    case "remove":
      if (!admin || target === uid) return denied();
      next.members = next.members.filter((id) => id !== target);
      break;
    case "share":
      if (
        !item ||
        item.addedBy !== uid ||
        !canonicalUrl(item.url) ||
        item.note.length > 500
      )
        return denied();
      next.items.unshift(item);
      break;
    case "unshare":
      if (!admin && !f.items.some((i) => i.id === target && i.addedBy === uid))
        return denied();
      next.items = next.items.filter((i) => i.id !== target);
      break;
  }
  return next;
}
