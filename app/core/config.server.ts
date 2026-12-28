import { createContext } from "react-router";

export type SupabaseConfig = { url: string; publishableKey: string };

export type SiteConfig = {
  supabase: SupabaseConfig | null;
  playStoreUrl: string | null;
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

export function readConfig(env: Record<string, unknown>): SiteConfig {
  const url = text(env.SUPABASE_URL);
  const publishableKey = text(env.SUPABASE_PUBLISHABLE_KEY);
  return {
    supabase: url && publishableKey ? { url, publishableKey } : null,
    playStoreUrl: text(env.PLAY_STORE_URL),
  };
}

export const configContext = createContext<SiteConfig>();
