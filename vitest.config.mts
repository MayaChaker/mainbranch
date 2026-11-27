import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    // The file cache of transformed modules broke runs on Windows after new
    // test files were added ("reading 'config'"). The suite is fast without it.
    fsModuleCache: false,
    include: ["{lib,schemas,app}/**/*.test.ts", "components/**/*.test.tsx"],
  },
});
