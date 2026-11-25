import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  resolve: {
    alias: {
      "skeleton/theme.css": fileURLToPath(new URL("../../skeleton/theme.css", import.meta.url)),
      "skeleton/shell.css": fileURLToPath(new URL("../../skeleton/shell.css", import.meta.url)),
    },
  },
});
