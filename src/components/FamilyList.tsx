import { useEffect, useState } from "react";
import { collection, doc, setDoc, onSnapshot, deleteDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase";
import { canonicalUrl, type NewsArticle } from "../services/newsApiService";

export function FamilyList({bookmarks}: {bookmarks: NewsArticle[]}) {
  const [group,setGroup] = useState("");
  const [active,setActive] = useState("");
  const [invite,setInvite] = useState("");
  const [items,setItems] = useState<{id:string;title:string;url:string}[]>([]);
  const [error,setError] = useState("");
  const [selected,setSelected] = useState("");
  const uid = auth.currentUser?.uid || "";
  useEffect(() => {
    if (!active) return;
    return onSnapshot(collection(db,"families",active,"articles"), snap => {
      setItems(snap.docs.map(d => ({id:d.id,title:String(d.data().title),url:String(d.data().url)})));
    }, e => setError(e.message));
  },[active]);
  const run = async (fn:()=>Promise<void>) => {setError("");try {await fn();} catch(e){setError(e instanceof Error ? e.message : "Operation failed");}};
  return <section style={{padding:"16px 0",borderTop:"1px solid #64748b"}}>
    <h2>Family reading list</h2>
    <button onClick={()=>void run(async()=>{
      const ref=doc(collection(db,"families"));
      const batch=writeBatch(db);
      batch.set(ref,{owner:uid});
      batch.set(doc(ref,"members",uid),{uid});
      await batch.commit();setActive(ref.id);setItems([]);
    })}>Create family</button>
    <form onSubmit={e=>{e.preventDefault();setItems([]);setError("");setActive(group.trim());}}>
      <label>Family ID <input required pattern="[A-Za-z0-9_-]+" value={group} onChange={e=>setGroup(e.target.value)}/></label><button>Open</button>
    </form>
    {active && <><p>Family ID: {active}</p>
      <form onSubmit={e=>{e.preventDefault();void run(async()=>{await setDoc(doc(db,"families",active,"members",invite.trim()),{uid:invite.trim()});setInvite("");});}}>
        <label>Invite member by account ID <input required pattern="[A-Za-z0-9_-]+" value={invite} onChange={e=>setInvite(e.target.value)}/></label><button>Invite (owner only)</button>
      </form>
      <p>Your account ID: {uid}</p>
      <form onSubmit={e=>{e.preventDefault();void run(async()=>{const a=bookmarks.find(x=>x.url===selected);if(!a)return;const url=canonicalUrl(a.url);if(!url)throw new Error("Invalid URL");await setDoc(doc(collection(db,"families",active,"articles")),{title:a.title,url,addedBy:uid});});}}>
        <select aria-label="Bookmark to share" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose bookmark</option>{bookmarks.map(a=><option key={a.id} value={a.url}>{a.title}</option>)}</select><button disabled={!selected}>Share</button>
      </form>
      <ul>{items.map(a=><li key={a.id}>{canonicalUrl(a.url) && <a href={a.url} target="_blank" rel="noreferrer">{a.title}</a>} <button onClick={()=>void run(()=>deleteDoc(doc(db,"families",active,"articles",a.id)))}>Remove</button></li>)}</ul>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
