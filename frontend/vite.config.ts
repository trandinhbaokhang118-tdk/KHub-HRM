import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "khub-retain-react-dom-runtime",
      apply: "build",
      enforce: "post",
      transform(code, id) {
        // React DOM is already a production runtime. Avoid Rollup recursively
        // analysing its reconciler; keep tree-shaking enabled for application code.
        if (id.replaceAll("\\", "/").includes("/node_modules/react-dom/cjs/")) {
          return { code, map: null, moduleSideEffects: "no-treeshake" };
        }
      },
    },
    {
      name: "khub-service-worker-release",
      apply: "build",
      generateBundle(_, bundle) {
        const outputNames = Object.keys(bundle).sort().join("\n");
        const revision = createHash("sha256").update(outputNames).digest("hex");
        const worker = readFileSync(
          new URL("./public/sw.js", import.meta.url),
          "utf8",
        );
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `/* KHub build ${revision} */\n${worker}`,
        });
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8009" },
  },
});
