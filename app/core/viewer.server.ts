import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteConfig } from "./config.server";
import { createSupabase } from "./supabase.server";
import { photoUrlOf, type Viewer } from "./viewer";

const PROFILE_TIMEOUT_MILLIS = 3_000;
// Only the dot on the bell needs it, so pages hardly wait for it.
const UNREAD_TIMEOUT_MILLIS = 1_000;
const SESSION_COOKIE = /(?:^|; )sb-[^=]*-auth-token(?:\.\d+)?=/;

export type ViewerResult = { viewer: Viewer | null; headers: Headers };

// False means signed out. True still has to be checked with Supabase.
export function hasSession(request: Request): boolean {
  return SESSION_COOKIE.test(request.headers.get("Cookie") ?? "");
}

// Every page loads this, so a problem with Supabase shows the signed-out bar, not an error.
export async function loadViewer(request: Request, config: SiteConfig): Promise<ViewerResult> {
  if (!config.supabase || !hasSession(request)) {
    return { viewer: null, headers: new Headers() };
  }
  const { client, headers } = createSupabase(request, config);
  try {
    const { data: session, error: sessionError } = await client.auth.getClaims();
    if (sessionError) throw sessionError;
    if (!session) return { viewer: null, headers };

    const [{ data: member, error }, unreadCount] = await Promise.all([
      client
        .from("members")
        .select("display_name, avatar_url")
        .eq("id", session.claims.sub)
        .abortSignal(AbortSignal.timeout(PROFILE_TIMEOUT_MILLIS))
        .maybeSingle<{ display_name: string; avatar_url: string | null }>(),
      countUnread(client),
    ]);
    if (error) throw new Error(error.message);
    const viewer = member && {
      name: member.display_name,
      photoUrl: photoUrlOf(member.avatar_url),
      unreadCount,
    };
    return { viewer, headers };
  } catch (error) {
    console.error(JSON.stringify({ message: "Couldn't load the viewer", error: String(error) }));
    return { viewer: null, headers };
  }
}

// Members can only read their own, so this doesn't need their ID.
async function countUnread(client: SupabaseClient): Promise<number> {
  const { count, error } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null)
    .abortSignal(AbortSignal.timeout(UNREAD_TIMEOUT_MILLIS));
  if (error) {
    console.error(JSON.stringify({ message: "Couldn't count unread", error: error.message }));
  }
  return count ?? 0;
}
