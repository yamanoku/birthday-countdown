import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "birthday",
    compatibilityDate: "2025-10-04",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./dist/index.js",
    previewUrls: true
  }
});
