export type Viewer = { name: string; photoUrl: string | null };

// The only other site that pages may load pictures from.
export const PHOTO_ORIGIN = "https://avatars.githubusercontent.com";
const PHOTO_PIXELS = 96;

// GitHub's photo of the member, in a small size unless a page asks for more. Anything from another site is ignored.
export function photoUrlOf(address: string | null, pixels = PHOTO_PIXELS): string | null {
  if (!address || !URL.canParse(address)) return null;
  const url = new URL(address);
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
