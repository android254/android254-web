import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";
import { ServerRouter, type EntryContext } from "react-router";

const RENDER_TIMEOUT_MILLIS = 6_000;

function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  routerContext: EntryContext,
) {
  // Vite's dev server injects inline styles and scripts that the policy would block.
  const nonce = import.meta.env.PROD ? crypto.randomUUID() : undefined;
  headers.set("Content-Type", "text/html; charset=utf-8");
  if (nonce) {
    headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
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
