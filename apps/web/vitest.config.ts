import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    // Node would load graphql twice (ESM and CommonJS); bundling keeps one copy.
    server: { deps: { inline: ["graphql", /@graphql-tools/, /@apollo/] } },
  },
});
