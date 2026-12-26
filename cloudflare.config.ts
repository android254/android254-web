import { bindings, defineConfig } from "cf/config";

// Deploys take these values from the environment. Locally, .dev.vars overrides them.
const fromEnvironment = (name: string) => bindings.text(process.env[name] ?? "");

export default defineConfig({
  worker: {
    name: "android254-web",
    compatibilityDate: "2026-12-26",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./workers/app.ts",
    observability: { enabled: true, traces: { enabled: true } },
    env: {
      SUPABASE_URL: fromEnvironment("SUPABASE_URL"),
      SUPABASE_PUBLISHABLE_KEY: fromEnvironment("SUPABASE_PUBLISHABLE_KEY"),
      PLAY_STORE_URL: fromEnvironment("PLAY_STORE_URL"),
    },
  },
});
