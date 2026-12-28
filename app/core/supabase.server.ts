import { createClient } from "@supabase/supabase-js";
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { SiteConfig, SupabaseConfig } from "./config.server";

// For data anyone can read. It ignores the visitor's session, so it never has cookies to return.
export function createPublicSupabase({ url, publishableKey }: SupabaseConfig) {
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// Create one client per request. Return `headers` with the response, or refreshed sessions are lost.
export function createSupabase(request: Request, config: SiteConfig) {
  if (!config.supabase) {
    throw new Error("Supabase isn't configured. Copy .dev.vars.example to .dev.vars.");
  }
  const headers = new Headers();
  const client = createServerClient(config.supabase.url, config.supabase.publishableKey, {
    cookieOptions: { httpOnly: true, secure: new URL(request.url).protocol === "https:" },
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("Cookie") ?? "").map(({ name, value }) => ({
          name,
          value: value ?? "",
        }));
      },
      setAll(cookies, cacheHeaders) {
        for (const { name, value, options } of cookies) {
          headers.append("Set-Cookie", serializeCookieHeader(name, value, options));
        }
        for (const [name, value] of Object.entries(cacheHeaders ?? {})) {
          headers.set(name, value);
        }
      },
    },
  });
  return { client, headers };
}
