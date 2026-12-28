const COOKIE = "return_to";
const COOKIE_PATH = "/auth";
const TEN_MINUTES_SECONDS = 600;
const PLACEHOLDER_ORIGIN = "https://site.invalid";

export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  if (!URL.canParse(value, PLACEHOLDER_ORIGIN)) return "/";
  const url = new URL(value, PLACEHOLDER_ORIGIN);
  // "/.//other.site" parses to the path "//other.site", which browsers read as another site.
  if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith("//")) return "/";
  if (url.pathname === COOKIE_PATH || url.pathname.startsWith(`${COOKIE_PATH}/`)) return "/";
  return url.pathname + url.search + url.hash;
}

export function readReturnPath(cookieHeader: string | null): string {
  const value = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  try {
    return safeReturnPath(decodeURIComponent(value ?? ""));
  } catch {
    return "/";
  }
}

export function returnPathCookie(path: string, secure: boolean): string {
  return cookie(encodeURIComponent(path), TEN_MINUTES_SECONDS, secure);
}

export function clearedReturnPathCookie(secure: boolean): string {
  return cookie("", 0, secure);
}

function cookie(value: string, maxAge: number, secure: boolean): string {
  const attributes = `Path=${COOKIE_PATH}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
  return `${COOKIE}=${value}; ${attributes}${secure ? "; Secure" : ""}`;
}
