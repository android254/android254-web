import type { ProfileLink } from "./profile";

const SLUG_MAX = 100;
const URL_MAX = 500;
const LINKEDIN =
  /^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s@:]+)\/?(?:[?#]\S*)?$/i;
const X_LINK =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/@?([a-z0-9_]{1,15})\/?(?:[?#]\S*)?$/i;
const X_HANDLE = /^@?([a-z0-9_]{1,15})$/i;
const SCHEME = /^https?:\/\/(?:www\.)?/i;
const WEBSITE = /^https?:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/i;

type EditedLink = "LINKEDIN" | "X" | "WEBSITE";

// The app's rules, so a link saved here can be edited there. Null means it isn't one.
export const linkUrls: Record<EditedLink, (text: string) => string | null> = {
  LINKEDIN: (text) => {
    const slug = LINKEDIN.exec(text)?.[1];
    return slug && slug.length <= SLUG_MAX ? `https://www.linkedin.com/in/${slug}` : null;
  },
  X: (text) => {
    const handle = (X_HANDLE.exec(text) ?? X_LINK.exec(text))?.[1];
    return handle ? `https://x.com/${handle}` : null;
  },
  WEBSITE: (text) => {
    const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    return WEBSITE.test(url) && URL.canParse(url) && url.length <= URL_MAX ? url : null;
  },
};

// How a saved link shows on the page and in its field.
export function linkText({ type, url }: ProfileLink): string {
  const handle = type === "X" ? X_LINK.exec(url)?.[1] : undefined;
  return handle ? `@${handle}` : url.replace(SCHEME, "").replace(/\/$/, "");
}

export function linkTextOf(links: readonly ProfileLink[], type: EditedLink): string {
  const link = links.find((saved) => saved.type === type);
  return link ? linkText(link) : "";
}
