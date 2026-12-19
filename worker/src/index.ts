import { XMLParser } from "fast-xml-parser";
interface Feed {url:string; name:string; topics:string[]}
interface Env { APPROVED_FEEDS?: string }
const parser = new XMLParser({ignoreAttributes:false,processEntities:false});
const list = (x:unknown): any[] => x == null ? [] : Array.isArray(x) ? x : [x];
const plain = (x:unknown) => typeof x === "string" ? x.replace(/<[^>]*>/g," ").trim().slice(0,1000) : "";
export default {
 async fetch(request:Request, env:Env):Promise<Response> {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || "";
  const allowed = ["https://vibeforlife.github.io","http://localhost:5173"];
  const headers = {"Content-Type":"application/json","Access-Control-Allow-Origin":allowed.includes(origin)?origin:allowed[0],"Vary":"Origin"};
  const respond = (data:unknown,status=200) => new Response(JSON.stringify(data),{status,headers});
  if(request.method!=="GET" || url.pathname!=="/rss") return respond({error:"Not found"},404);
  let feeds:Feed[];
  try { feeds=JSON.parse(env.APPROVED_FEEDS || "[]"); if(!Array.isArray(feeds)) throw Error(); } catch {return respond({error:"Invalid feed registry"},503);}
  const topic=url.searchParams.get("topic") || "all";
  if(!/^(all|top|politics|world|technology|business|science|health|sports|environment|entertainment|canada|palestine)$/.test(topic))return respond({error:"Invalid topic"},400);
  const eligible=feeds.filter(f=>topic==="all"||topic==="top"||f.topics.includes(topic));
  const offset=Math.floor(Date.now()/600000)*20 % Math.max(1,eligible.length);
  const selected=[...eligible.slice(offset),...eligible.slice(0,offset)].slice(0,20);
  if(!selected.length) return respond({error:"No approved feeds configured for topic"},503);
  const results=await Promise.allSettled(selected.map(async f=>{
   if(new URL(f.url).protocol!=="https:") throw Error("HTTPS required");
   const response=await fetch(f.url,{redirect:"error",signal:AbortSignal.timeout(8000),cf:{cacheEverything:true,cacheTtl:600}} as RequestInit);
   if(!response.ok) throw Error("Feed unavailable");
   const reader=response.body?.getReader(); if(!reader) throw Error("Empty feed");
   const decoder=new TextDecoder(); let xml="",size=0;
   try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1500000)throw Error("Feed too large");xml+=decoder.decode(value,{stream:true});}xml+=decoder.decode();} finally {await reader.cancel().catch(()=>{});}
   if(/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error("Unsupported XML declaration");
   const parsed=parser.parse(xml);
   return list(parsed.rss?.channel?.item ?? parsed.feed?.entry).slice(0,30).flatMap(item=>{
    const link=typeof item.link==="string"?item.link:list(item.link).find(l=>l?.["@_rel"]==="alternate"||!l?.["@_rel"])?.["@_href"];
    const title=plain(item.title?.["#text"]??item.title);
    if(!title||typeof link!=="string")return [];
    try {if(!["https:","http:"].includes(new URL(link).protocol))return [];}catch{return [];}
    return [{title,url:link,source:f.name,description:plain(item.description??item.summary?.["#text"]??item.summary),publishedAt:plain(item.pubDate??item.published??item.updated)}];
   });
  }));
  if(results.every(r=>r.status==="rejected"))return respond({error:"All feeds unavailable"},502);
  const articles=results.flatMap(r=>r.status==="fulfilled"?r.value:[]);
  return new Response(JSON.stringify(articles),{headers:{...headers,"Cache-Control":"public, max-age=300"}});
 }
};
