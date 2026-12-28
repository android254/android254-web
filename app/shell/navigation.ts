import type { IconName } from "~/ui/icon";

export type NavItem = { label: string; to: string; icon: IconName };

export const primaryLinks: NavItem[] = [
  { label: "Events", to: "/events", icon: "event" },
  { label: "About", to: "/about", icon: "info" },
  { label: "Sponsors", to: "/sponsor", icon: "business" },
  { label: "Call for Speakers", to: "/speak", icon: "mic" },
  { label: "Donate", to: "/donate", icon: "star" },
];

const communityLink: NavItem = { label: "Community", to: "/members", icon: "groups" };

// Visitors can't open the members, so only members get the link.
export function mainLinks(signedIn: boolean): NavItem[] {
  const [events, ...others] = primaryLinks;
  return signedIn && events ? [events, communityLink, ...others] : primaryLinks;
}

// In the menu under the member's name.
export const memberLinks: { label: string; to: string }[] = [
  { label: "Your profile", to: "/profile" },
  { label: "My talks", to: "/speak/talks" },
  { label: "Settings", to: "/profile/settings" },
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
      { label: "Events", to: "/events" },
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
  "/sponsors": "Our sponsors",
  "/donate": "Make a gift",
};
