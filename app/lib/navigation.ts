import type { IconName } from "~/components/icon";

export type NavItem = { label: string; to: string; icon: IconName };

export const primaryLinks: NavItem[] = [
  { label: "About", to: "/about", icon: "info" },
  { label: "Sponsors", to: "/sponsor", icon: "business" },
  { label: "Call for Speakers", to: "/speak", icon: "mic" },
  { label: "Donate", to: "/donate", icon: "star" },
];

export const legalLinks: NavItem[] = [
  { label: "Privacy policy", to: "/privacy", icon: "visibility" },
  { label: "Terms of service", to: "/terms", icon: "article" },
  { label: "Delete your account", to: "/delete-account", icon: "delete" },
];

export const footerGroups: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: "Community",
    links: [
      { label: "About us", to: "/about" },
      { label: "Code of conduct", to: "/code-of-conduct" },
      { label: "Our sponsors", to: "/sponsors" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { label: "Call for Speakers", to: "/speak" },
      { label: "Sponsor a meetup", to: "/sponsor" },
      { label: "Make a gift", to: "/donate" },
    ],
  },
  { title: "Legal", links: legalLinks },
];

// Pages that are linked but not built yet. Remove an entry when its real route lands.
export const plannedPages: Record<string, string> = {
  "/about": "About us",
  "/sponsor": "Sponsor a meetup",
  "/sponsors": "Our sponsors",
  "/speak": "Call for Speakers",
  "/donate": "Make a gift",
  "/privacy": "Privacy policy",
  "/terms": "Terms of service",
  "/delete-account": "Delete your account",
  "/code-of-conduct": "Code of conduct",
  "/sign-in": "Sign in",
};
