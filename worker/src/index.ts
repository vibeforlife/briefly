import { aggregate, consume, minute } from "./gateway";
import type { Secrets, Source } from "./providers";
// Reviewed, fixed destinations only. Never accept URLs or provider names from callers.
const approved: Source[] = [];
interface Env {
  GATEWAY: DurableObjectNamespace;
  STAGE?: string;
  INTERNAL_TOKEN?: string;
  PROVIDER_KEYS?: string;
}
export default {
  async fetch(request: Request, env: Env) {
    if (
      env.STAGE !== "isolated-development" ||
      !env.INTERNAL_TOKEN ||
      env.INTERNAL_TOKEN.length < 32 ||
      request.headers.get("Authorization") !== "Bearer " + env.INTERNAL_TOKEN
    )
      return new Response(null, { status: 403 });
    const u = new URL(request.url);
    if (request.method !== "GET" || u.pathname !== "/feed" || u.search)
      return new Response(null, { status: 404 });
    if (!approved.length)
      return new Response("No authorized sources", { status: 503 });
    return env.GATEWAY.get(env.GATEWAY.idFromName("family")).fetch(
      "https://internal/feed",
    );
  },
};
export class Gateway {
  private state: DurableObjectState;
  private env: Env;
  private tail = Promise.resolve();
  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }
  async fetch() {
    const job = this.tail.then(async () => {
      const store = this.state.storage;
      if (!(await consume(store, "minute", minute, 30, Date.now())))
        return new Response(null, { status: 429 });
      const keys: Secrets = JSON.parse(this.env.PROVIDER_KEYS || "{}");
      return Response.json(await aggregate(approved, store, keys));
    });
    this.tail = job.then(
      () => {},
      () => {},
    );
    return job;
  }
}
