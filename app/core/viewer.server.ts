import type { SiteConfig } from "./config.server";
import { createSupabase } from "./supabase.server";
import { photoUrlOf, type Viewer } from "./viewer";

const PROFILE_TIMEOUT_MILLIS = 3_000;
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

    const { data: member, error } = await client
      .from("members")
      .select("display_name, avatar_url")
      .eq("id", session.claims.sub)
      .abortSignal(AbortSignal.timeout(PROFILE_TIMEOUT_MILLIS))
      .maybeSingle<{ display_name: string; avatar_url: string | null }>();
    if (error) throw new Error(error.message);
    const viewer = member && {
      name: member.display_name,
      photoUrl: photoUrlOf(member.avatar_url),
    };
    return { viewer, headers };
  } catch (error) {
    console.error(JSON.stringify({ message: "Couldn't load the viewer", error: String(error) }));
    return { viewer: null, headers };
  }
}
