import { redirect } from "react-router";
import type { SiteConfig } from "~/core/config.server";
import {
  clearedReturnPathCookie,
  readReturnPath,
  returnPathCookie,
  safeReturnPath,
} from "~/core/return-path";
import { createSupabase } from "~/core/supabase.server";

export async function startGithubSignIn(request: Request, config: SiteConfig) {
  const form = await request.formData();
  const { origin, protocol } = new URL(request.url);
  const { client, headers } = createSupabase(request, config);
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true },
  });
  if (error) throw error;
  headers.append(
    "Set-Cookie",
    returnPathCookie(safeReturnPath(form.get("returnTo")), protocol === "https:"),
  );
  return redirect(data.url, { headers });
}

export type SignInResult = { signedIn: boolean; returnTo: string; headers: Headers };

export async function finishGithubSignIn(
  request: Request,
  config: SiteConfig,
): Promise<SignInResult> {
  const { searchParams, protocol } = new URL(request.url);
  const returnTo = readReturnPath(request.headers.get("Cookie"));
  const { client, headers } = createSupabase(request, config);
  headers.append("Set-Cookie", clearedReturnPathCookie(protocol === "https:"));

  const code = searchParams.get("code");
  if (!code) {
    logFailure(searchParams.get("error_code") ?? searchParams.get("error") ?? "no code");
    return { signedIn: false, returnTo, headers };
  }
  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error) logFailure(error.code ?? error.name);
  return { signedIn: !error, returnTo, headers };
}

export function wasCancelled(request: Request): boolean {
  const { searchParams } = new URL(request.url);
  return searchParams.get("error") === "access_denied" && !searchParams.has("error_code");
}

export async function signOut(request: Request, config: SiteConfig) {
  const form = await request.formData();
  const { client, headers } = createSupabase(request, config);
  // Signing out everywhere is the default, and would also sign the member out of the app.
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) console.error(JSON.stringify({ message: "Sign-out failed", error: error.name }));
  return redirect(safeReturnPath(form.get("returnTo")), { headers });
}

function logFailure(reason: string) {
  console.error(JSON.stringify({ message: "Sign-in failed", reason }));
}
