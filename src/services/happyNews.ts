import type { Article as NewsArticle } from "../../shared/news";
export function isHappyNews(article: NewsArticle): boolean {
  const text = article.title.toLowerCase();
  if (
    /\b(war|attack|attacks|crash|flooding|bombing|injured|violence|tragedy|not|never|fails|killed|deaths?|deadly|massacre|fatal|famine|catastrophe|shattered|failed|fraud|scam|denied|setback)\b/.test(
      text,
    )
  )
    return false;
  if (
    /\b(breakthrough|rescued|recovered|restored|reunited|eradicated|saved from extinction|record recovery|peace agreement|successful treatment|clean energy milestone|expanded access|reduced poverty|volunteers help)\b/.test(
      text,
    )
  )
    return true;
  try {
    return (
      article.kind === "Constructive" ||
      /^(www\.)?(positive\.news|goodnewsnetwork\.org|reasonstobecheerful\.world|goodgoodgood\.co|fixthenews\.com)$/.test(
        new URL(article.url).hostname,
      )
    );
  } catch {
    return false;
  }
}
