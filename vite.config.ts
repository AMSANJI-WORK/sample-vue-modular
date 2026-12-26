import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { installApi } from "./server/http";
export default defineConfig({
  plugins: [
    vue(),
    {
      name: "local-fixture-api",
      configureServer: installApi,
      configurePreviewServer: installApi,
    },
  ],
  server: { host: "127.0.0.1", port: 5174, strictPort: true },
  preview: { host: "127.0.0.1", port: 5174, strictPort: true },
  test: {
    include: ["src/**/*.spec.ts", "server/*.spec.ts"],
    environment: "jsdom",
    maxWorkers: 2,
  },
});
