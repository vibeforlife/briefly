import { aggregate, consume, minute } from "../worker/src/gateway";
import type { Source } from "../worker/src/providers";

// Private development only. No caller-controlled upstream or credentials.
export const liveSources: Source[] = [
  {
    id: "global-voices",
    name: "Global Voices",
    feed: "https://globalvoices.org/feed/",
    topics: ["world"],
    kind: "Journalism",
  },
  ...Object.entries({
    canada: "world/north-america/canada",
    palestine: "world/middle-east-north-africa/palestine",
    health: "topics/health",
    business: "topics/economics-business",
    environment: "topics/environment",
    technology: "topics/technology",
  }).map(([topic, path]) => ({
    id: "global-voices-" + topic,
    name: "Global Voices",
    feed: "https://globalvoices.org/-/" + path + "/feed/",
    topics: [topic, "world"],
    kind: "Journalism",
  })),
  {
    id: "conversation-global",
    name: "The Conversation",
    feed: "https://theconversation.com/global/articles.atom",
    kind: "Analysis",
  },
  {
    id: "nasa",
    name: "NASA",
    feed: "https://www.nasa.gov/feed/",
    topics: ["science"],
    kind: "Government agency",
    region: "United States",
  },
].map((s) => ({
  ...s,
  provider: "rss",
  language: "en",
  timeout: 9000,
  limit: 48,
}));

const memory = new Map<string, unknown>();
const store = {
  async get<T>(k: string) {
    return memory.get(k) as T | undefined;
  },
  async put<T>(k: string, v: T) {
    memory.set(k, v);
  },
};
let pending: ReturnType<typeof aggregate> | undefined;
export async function live(
  sources: Source[] = liveSources,
  allowEmpty = false,
) {
  if (!pending) {
    pending = (async () => {
      if (!(await consume(store, "requests", minute, 30, Date.now())))
        throw Error("Slow down");
      return aggregate(sources, store, {});
    })().finally(() => {
      pending = undefined;
    });
  }
  const result = await pending;
  if (!allowEmpty && !result.articles.length)
    throw Error("No live feeds available");
  return { ...result, sample: false };
}
