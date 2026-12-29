import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Node would load graphql twice (ESM and CommonJS); bundling both keeps one copy.
    server: { deps: { inline: ["graphql", /@graphql-tools/] } },
  },
});
