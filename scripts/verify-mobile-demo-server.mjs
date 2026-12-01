import assert from "node:assert/strict";
import http from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:5175";
const home = await fetch(base + "/login");
assert.equal(home.status, 200);
assert.equal(home.headers.get("cache-control"), "no-cache");
const html = await home.text();
const asset =
  html.match(/src="([^"]+\/assets\/[^\"]+\.js)"/)?.[1] ||
  html.match(/src="(\/assets\/[^\"]+\.js)"/)?.[1];
assert.ok(asset);
const bundle = await fetch(base + asset);
assert.equal(bundle.status, 200);
assert.match(bundle.headers.get("cache-control"), /immutable/);
assert.equal(bundle.headers.get("content-encoding"), "gzip");
assert.equal(bundle.headers.get("vary"), "Accept-Encoding");
const api = await fetch(base + "/api/health");
assert.equal(api.status, 200);
assert.equal(api.headers.get("cache-control"), "no-store");
const privateResponse = await fetch(base + "/api/v1/me");
assert.equal(privateResponse.status, 401);
assert.equal(privateResponse.headers.get("cache-control"), "no-store");
const missing = await fetch(base + "/assets/not-present.js");
assert.equal(missing.status, 404);
const post = await fetch(base + "/login", { method: "POST" });
assert.equal(post.status, 405);
const traversal = await new Promise((resolve, reject) => {
  http
    .get(base + "/%2e%2e%5c.env", (r) => {
      r.resume();
      resolve(r.statusCode);
    })
    .on("error", reject);
});
assert.equal(traversal, 403);
const result = {
  html: home.status,
  asset: bundle.status,
  gzip: true,
  immutable: true,
  api: api.status,
  apiNoStore: true,
  privateUnauthorized: privateResponse.status,
  missingAsset: missing.status,
  postStatic: post.status,
  traversal,
};
await mkdir("docs/verification/mobile-local-2026-12-01", { recursive: true });
await writeFile(
  "docs/verification/mobile-local-2026-12-01/server.json",
  JSON.stringify(result, null, 2),
);
console.log(result);
