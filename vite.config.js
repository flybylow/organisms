import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const modelsRoot = path.resolve("models");

function contentType(file) {
  if (file.endsWith(".glb")) return "model/gltf-binary";
  if (file.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}

function serveModels() {
  return {
    name: "serve-models",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (!url.startsWith("/models/")) return next();
        const file = path.resolve("." + decodeURIComponent(url));
        if (!file.startsWith(modelsRoot + path.sep)) {
          res.statusCode = 403;
          res.end();
          return;
        }
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return next();
        res.setHeader("Content-Type", contentType(file));
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      fs.cpSync("models", "dist/models", { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [serveModels()],
  build: {
    rollupOptions: {
      // organism viewer (/), microscope (/scope/), vertebra ring lab (/ring/)
      input: {
        main: path.resolve("index.html"),
        scope: path.resolve("scope/index.html"),
        ring: path.resolve("ring/index.html"),
      },
    },
  },
  server: {
    port: 5174,
    strictPort: true,
  },
});
