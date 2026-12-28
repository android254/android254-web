import { useLocation } from "react-router";

// Remembers the current page, so people come back to it after signing in.
export function useSignInPath(): string {
  const { pathname, search } = useLocation();
  if (pathname === "/" && !search) return "/sign-in";
  return `/sign-in?${new URLSearchParams({ returnTo: pathname + search })}`;
}
