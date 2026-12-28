import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";
import { ServerRouter, type EntryContext, type RouterContextProvider } from "react-router";
import { configContext } from "./core/config.server";
import { PHOTO_ORIGIN } from "~/core/viewer";

const RENDER_TIMEOUT_MILLIS = 6_000;

// Browsers check every address a submitted form is redirected to, so sign-in needs these two.
function formTargets(supabaseUrl: string | undefined) {
  return supabaseUrl ? `'self' ${new URL(supabaseUrl).origin} https://github.com` : "'self'";
}

function contentSecurityPolicy(nonce: string, supabaseUrl: string | undefined) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self'",
    `img-src 'self' data: ${PHOTO_ORIGIN}${supabaseUrl ? ` ${new URL(supabaseUrl).origin}` : ""}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    `form-action ${formTargets(supabaseUrl)}`,
    "frame-ancestors 'none'",
  ].join("; ");
}

export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider,
) {
  // Vite's dev server injects inline styles and scripts that the policy would block.
  const nonce = import.meta.env.PROD ? crypto.randomUUID() : undefined;
  headers.set("Content-Type", "text/html; charset=utf-8");
  if (nonce) {
    const supabaseUrl = loadContext.get(configContext).supabase?.url;
    headers.set("Content-Security-Policy", contentSecurityPolicy(nonce, supabaseUrl));
  }
  if (request.method === "HEAD") {
    return new Response(null, { status, headers });
  }

  let responseStatus = status;
  const body = await renderToReadableStream(
    <ServerRouter context={routerContext} url={request.url} nonce={nonce} />,
    {
      nonce,
      signal: AbortSignal.timeout(RENDER_TIMEOUT_MILLIS),
      onError(error: unknown) {
        responseStatus = 500;
        console.error(JSON.stringify({ message: "Render failed", error: String(error) }));
      },
    },
  );
  if (isbot(request.headers.get("User-Agent") ?? "")) {
    await body.allReady;
  }
  return new Response(body, { status: responseStatus, headers });
}
