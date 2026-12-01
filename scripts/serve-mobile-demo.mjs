// Local-only production bundle server. No account data or API responses are cached.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
const port = Number(process.env.KHUB_DEMO_PORT || 5175);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};
await stat(resolve(root, "index.html"));
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/api" || req.url?.startsWith("/api/")) {
    const upstream = http.request(
      {
        hostname: "127.0.0.1",
        port: 8000,
        path: req.url,
        method: req.method,
        headers: req.headers,
        timeout: 30000,
      },
      (response) => {
        res.writeHead(response.statusCode || 502, {
          ...response.headers,
          "cache-control": "no-store",
        });
        response.pipe(res);
      },
    );
    upstream.on("timeout", () => upstream.destroy());
    upstream.on("error", () => {
      if (!res.headersSent)
        res.writeHead(502, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({ message: "API local chưa chạy trên cổng 8000." }),
      );
    });
    req.pipe(upstream);
    return;
  }
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405);
    res.end();
    return;
  }
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    let path = resolve(root, "." + pathname);
    if (path !== resolve(root) && !path.startsWith(resolve(root) + sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      if ((await stat(path)).isDirectory()) path = resolve(path, "index.html");
    } catch {
      if (extname(pathname)) {
        res.writeHead(404);
        res.end();
        return;
      }
      path = resolve(root, "index.html");
    }
    let bytes = await readFile(path);
    const type = types[extname(path)] || "application/octet-stream";
    res.setHeader("Content-Type", type);
    res.setHeader(
      "Cache-Control",
      pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : pathname.startsWith("/fonts/")
          ? "public, max-age=604800"
          : "no-cache",
    );
    if (bytes.length > 1024 && /javascript|text\/|json|svg/.test(type))
      res.setHeader("Vary", "Accept-Encoding");
    if (
      bytes.length > 1024 &&
      /javascript|text\/|json|svg/.test(type) &&
      /\bgzip\b/.test(req.headers["accept-encoding"] || "")
    ) {
      bytes = gzipSync(bytes);
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
    }
    res.setHeader("Content-Length", bytes.length);
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch {
    res.writeHead(500);
    res.end("Không tải được bundle. Build lại frontend.");
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    `Mobile production demo: http://127.0.0.1:${port}; API -> 127.0.0.1:8000`,
  ),
);
