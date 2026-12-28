import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { bindings, defineConfig } from "cf/config";

const LOCAL_VALUES = ".dev.vars";

// The Cloudflare plugin only reads secrets from .dev.vars, and these are plain values.
// Builds never read the file, so a deploy can't pick up local values.
function readValues(mode: string | undefined): NodeJS.Dict<string> {
  if (mode !== "development" || !existsSync(LOCAL_VALUES)) return process.env;
  return { ...process.env, ...parseEnv(readFileSync(LOCAL_VALUES, "utf8")) };
}

export default defineConfig(({ mode }) => {
  const values = readValues(mode);
  const text = (name: string) => bindings.text(values[name] ?? "");
  return {
    worker: {
      name: "www",
      compatibilityDate: "2026-12-26",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "./workers/app.ts",
      observability: { enabled: true, traces: { enabled: true } },
      env: {
        SUPABASE_URL: text("SUPABASE_URL"),
        SUPABASE_PUBLISHABLE_KEY: text("SUPABASE_PUBLISHABLE_KEY"),
        PLAY_STORE_URL: text("PLAY_STORE_URL"),
      },
    },
  };
});
