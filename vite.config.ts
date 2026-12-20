import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { live } from "./dev/live";
import { fixtures } from "./dev/fixtures";
const previewHost = process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? "";
const socket = /^[a-z0-9-]+--preview\.chatgpt\.site$/.test(previewHost)
  ? " wss://" + previewHost
  : "";
async function edition() {
  return process.env.BRIEFLY_FIXTURES === "1"
    ? { ...(await fixtures()), sample: true }
    : live();
}
export default defineConfig({
  base: "/briefly/",
  define: {
    "import.meta.env.VITE_TEST_FEED": JSON.stringify(
      process.env.BRIEFLY_FIXTURES === "1",
    ),
  },
  server: {
    host: "127.0.0.1",
    strictPort: true,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.dev.vars*",
        "**/*.{crt,pem}",
        "**/.git/**",
        "**/.wrangler/**",
      ],
    },
    headers: {
      "Content-Security-Policy":
        `connect-src 'self'${socket} https://vibeforlife.github.io ws://127.0.0.1:5173 ws://127.0.0.1:5174 http://127.0.0.1:8080 http://127.0.0.1:9099; object-src 'none'; base-uri 'self'`,
    },
  },
  plugins: [
    react(),
    {
      name: "isolated-news",
      configurePreviewServer(server) {
        server.middlewares.use("/briefly/api/feed", async (_req, res) => {
          res.setHeader("Content-Type", "application/json");
          try {
            res.end(JSON.stringify(await edition()));
          } catch {
            res.statusCode = 503;
            res.end("{}");
          }
        });
      },
      configureServer(server) {
        server.middlewares.use("/briefly/api/feed", async (req, res) => {
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          if (req.method !== "GET" || req.url !== "/") {
            res.statusCode = 404;
            res.end();
            return;
          }
          try {
            if (process.env.LOCAL_GATEWAY_TOKEN) {
              const result = await fetch("http://127.0.0.1:8787/feed", {
                headers: {
                  Authorization: "Bearer " + process.env.LOCAL_GATEWAY_TOKEN,
                },
                redirect: "error",
                signal: AbortSignal.timeout(18000),
              });
              if (!result.ok) throw Error();
              res.end(JSON.stringify(await result.json()));
            } else
              try {
                res.end(JSON.stringify(await edition()));
              } catch {
                res.statusCode = 503;
                res.end("{}");
              }
          } catch {
            res.statusCode = 503;
            res.end("{}");
          }
        });
      },
    },
  ],
});
