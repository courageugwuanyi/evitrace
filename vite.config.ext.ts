import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "path";
import { readFile, rm, writeFile } from "fs/promises";

const PRODUCTION_WEB_APP_URL = "https://getevitrace.com";
const OUT_DIR = resolve(__dirname, "dist-ext");

// Normalize whatever the developer put in VITE_WEB_APP_URL down to a bare
// origin (scheme + host + port), defaulting to production when unset/invalid.
function normalizeOrigin(value: string | undefined): string {
  const trimmed = (value ?? "").trim().replace(/\/$/, "");
  if (!trimmed) return PRODUCTION_WEB_APP_URL;
  try {
    return new URL(trimmed).origin;
  } catch {
    return PRODUCTION_WEB_APP_URL;
  }
}

// The popup (a Vite-processed React app) reads the origin via `import.meta.env`,
// but `public/background.js` and `public/manifest.json` are copied verbatim and
// never see env vars. This plugin rewrites those two emitted files so a local
// build actually targets the configured web app instead of production.
function extensionWebAppOriginPlugin(webAppOrigin: string): Plugin {
  return {
    name: "evitrace-extension-web-app-origin",
    apply: "build",
    async closeBundle() {
      // Nothing to do for production builds: the static files already match.
      if (webAppOrigin === PRODUCTION_WEB_APP_URL) return;

      // 1) Service worker: replacing the single WEB_APP_ORIGIN literal cascades
      //    to every match pattern and deep link derived from it.
      const backgroundPath = resolve(OUT_DIR, "background.js");
      try {
        const original = await readFile(backgroundPath, "utf8");
        const patched = original.replaceAll(PRODUCTION_WEB_APP_URL, webAppOrigin);
        if (patched !== original) await writeFile(backgroundPath, patched);
      } catch (error) {
        this.warn(`Unable to patch dist-ext/background.js origin: ${(error as Error).message}`);
      }

      // 2) Manifest: add the dev origin to host permissions + content script
      //    matches so session sync (executeScript + content.js) works locally.
      const manifestPath = resolve(OUT_DIR, "manifest.json");
      try {
        const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
          host_permissions?: string[];
          content_scripts?: Array<{ matches?: string[] }>;
        };
        const matchPattern = `${webAppOrigin}/*`;

        manifest.host_permissions = Array.from(
          new Set([matchPattern, ...(manifest.host_permissions ?? [])]),
        );
        for (const entry of manifest.content_scripts ?? []) {
          entry.matches = Array.from(new Set([matchPattern, ...(entry.matches ?? [])]));
        }

        await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
      } catch (error) {
        this.warn(`Unable to patch dist-ext/manifest.json origin: ${(error as Error).message}`);
      }
    },
  };
}

// Vite copies all of public/ into the package. These files only serve the website.
const WEB_ONLY_FILES = [
  "founder.jpg",
  "og-image.png",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "assets/.DS_Store",
  ".DS_Store",
  "icons/linkedin-cover.png",
  "icons/linkedin-cover.svg",
  "icons/apple-touch-icon.png",
  "icons/favicon-48.png",
  "icons/favicon-96.png",
  "icons/favicon-192.png",
  "icons/favicon-512.png",
];

function removeWebOnlyFilesPlugin(): Plugin {
  return {
    name: "evitrace-extension-remove-web-only-files",
    apply: "build",
    async closeBundle() {
      await Promise.all(WEB_ONLY_FILES.map((file) => rm(resolve(OUT_DIR, file), { force: true })));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const webAppOrigin = normalizeOrigin(env.VITE_WEB_APP_URL);

  return {
    plugins: [
      react(),
      tailwindcss(),
      extensionWebAppOriginPlugin(webAppOrigin),
      removeWebOnlyFilesPlugin(),
    ],
    // Single source of truth for the popup bundle; matches what the plugin
    // above injects into background.js / manifest.json.
    define: {
      "import.meta.env.VITE_WEB_APP_URL": JSON.stringify(webAppOrigin),
    },
    resolve: {
      alias: {
        "@": resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: "dist-ext",
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: resolve(__dirname, "popup.html"),
        },
      },
    },
  };
});
