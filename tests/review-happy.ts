import {readFileSync} from "node:fs";
import type {Article} from "../shared/news";
import {isHappyNews} from "../src/services/happyNews";
const {articles}:{articles:Article[]}=JSON.parse(readFileSync("dist/feed.json","utf8"));
const publishers=new Set(articles.filter(a=>a.kind==="Constructive").map(a=>a.source));
for(const name of publishers){
 const list=articles.filter(a=>a.source===name);
 console.log("::notice::"+JSON.stringify([name,...list.map(a=>a.title)]).replaceAll("%","%25").slice(0,55000));
}
const selected=articles.filter(a=>isHappyNews(a)&&a.kind!=="Constructive");
console.log("::notice::"+JSON.stringify(["Other",...selected.map(a=>a.title)]).replaceAll("%","%25").slice(0,55000));
