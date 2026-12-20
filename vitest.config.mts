import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.ts"],
    coverage: { provider: "v8", reporter: ["text", "html"] },
  },
});
