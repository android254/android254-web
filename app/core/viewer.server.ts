import type { SiteConfig } from "./config.server";
import { createSupabase } from "./supabase.server";
import type { Viewer } from "./viewer";

const PROFILE_TIMEOUT_MILLIS = 3_000;
const SESSION_COOKIE = /(?:^|; )sb-[^=]*-auth-token(?:\.\d+)?=/;

export type ViewerResult = { viewer: Viewer | null; headers: Headers };

// Every page loads this, so a problem with Supabase shows the signed-out bar, not an error.
export async function loadViewer(request: Request, config: SiteConfig): Promise<ViewerResult> {
  if (!config.supabase || !SESSION_COOKIE.test(request.headers.get("Cookie") ?? "")) {
    return { viewer: null, headers: new Headers() };
  }
  const { client, headers } = createSupabase(request, config);
  try {
    const { data: session, error: sessionError } = await client.auth.getClaims();
    if (sessionError) throw sessionError;
    if (!session) return { viewer: null, headers };

    const { data: member, error } = await client
      .from("members")
      .select("display_name")
      .eq("id", session.claims.sub)
      .abortSignal(AbortSignal.timeout(PROFILE_TIMEOUT_MILLIS))
      .maybeSingle<{ display_name: string }>();
    if (error) throw new Error(error.message);
    return { viewer: member && { name: member.display_name }, headers };
  } catch (error) {
    console.error(JSON.stringify({ message: "Couldn't load the viewer", error: String(error) }));
    return { viewer: null, headers };
  }
}
