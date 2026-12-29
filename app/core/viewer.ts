export type Viewer = {
  name: string;
  photoUrl: string | null;
  // Of their notifications. 0 too when it couldn't be loaded.
  unreadCount: number;
  // False too when it couldn't be checked. Pages for organisers check it themselves.
  isOrganiser: boolean;
};

// Pages may load pictures from here and from our own storage. The security policy in
// entry.server.tsx enforces it.
export const PHOTO_ORIGIN = "https://avatars.githubusercontent.com";
const PHOTO_PIXELS = 96;

const OWN_PHOTOS = "/storage/v1/object/public/avatars/";

// One the member uploaded, rather than the one from GitHub.
export function isOwnPhoto(address: string | null): boolean {
  return (
    address !== null && URL.canParse(address) && new URL(address).pathname.startsWith(OWN_PHOTOS)
  );
}

// The member's photo, in a small size when it's from GitHub. Anything else is ignored.
export function photoUrlOf(address: string | null, pixels = PHOTO_PIXELS): string | null {
  if (!address || !URL.canParse(address)) return null;
  const url = new URL(address);
  if (isOwnPhoto(address)) return url.href;
  if (url.origin !== PHOTO_ORIGIN) return null;
  url.searchParams.set("s", String(pixels));
  return url.href;
}

// The same rule as the app's Avatar.
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words.at(-1)] : words;
  return chosen.map((word) => [...(word ?? "")][0]?.toUpperCase() ?? "").join("");
}

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}
