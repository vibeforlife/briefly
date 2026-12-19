import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fixtures } from "./dev/fixtures";
export default defineConfig({
  base: "/briefly/",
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
        "connect-src 'self' ws://127.0.0.1:5173 http://127.0.0.1:8080 http://127.0.0.1:9099; object-src 'none'; base-uri 'self'",
    },
  },
  plugins: [
    react(),
    {
      name: "isolated-news",
      configurePreviewServer(server) {
        server.middlewares.use("/briefly/api/feed", async (_req, res) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ...(await fixtures()), sample: true }));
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
              res.end(JSON.stringify({ ...(await fixtures()), sample: true }));
          } catch {
            res.statusCode = 503;
            res.end("{}");
          }
        });
      },
    },
  ],
});
