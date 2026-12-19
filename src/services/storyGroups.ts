import type { NewsArticle } from "./newsApiService";
const stop = new Set("the a an and or in on at to for of with from by is are was were as after before over new says said".split(" "));
const tokens = (s:string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>w.length>2&&!stop.has(w)) || []);
export function related(a:NewsArticle,b:NewsArticle):boolean {
 if(a.url===b.url || a.source===b.source) return false;
 const t1=Date.parse(a.publishedAt),t2=Date.parse(b.publishedAt);
 if(!Number.isFinite(t1)||!Number.isFinite(t2)||Math.abs(t1-t2)>48*3600000)return false;
 const x=tokens(a.title),y=tokens(b.title);
 const overlap=[...x].filter(w=>y.has(w)).length;
 return overlap>=4 && overlap/Math.max(x.size,y.size)>=0.65;
}
export function groupStories(articles:NewsArticle[]):NewsArticle[][] {
 const groups:NewsArticle[][]=[];
 for(const a of articles){const g=groups.find(g=>related(g[0],a));if(g)g.push(a);else groups.push([a]);}
 return groups;
}
