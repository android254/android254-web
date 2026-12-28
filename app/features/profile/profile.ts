import type { Topic } from "~/features/topics/topics";

export type ProfileLink = {
  type: "GITHUB" | "LINKEDIN" | "X" | "WEBSITE" | "OTHER";
  url: string;
};

// What the API replaces when a profile is saved.
export type ProfileUpdate = {
  displayName: string;
  headline: string | null;
  // The app doesn't show it, so there's no field for it here either.
  bio: string | null;
  location: string | null;
  links: ProfileLink[];
  showInNetwork: boolean;
  openToWork: boolean;
  openToCollaborate: boolean;
  acceptsMentees: boolean;
};

export type Profile = ProfileUpdate & {
  githubHandle: string;
  homeChapterId: string | null;
  isOrganiser?: boolean;
  avatarUrl: string | null;
  topicIds: string[];
  customTopics: Topic[];
  tags: { id: string; label: string }[];
};

export type Visibility = "showInNetwork" | "openToWork" | "openToCollaborate" | "acceptsMentees";

export const visibilities: readonly { name: Visibility; title: string; description: string }[] = [
  {
    name: "showInNetwork",
    title: "Show me in the developer network",
    description: "Members can find you by name and skills.",
  },
  {
    name: "openToWork",
    title: "Open to work",
    description: "Members see it beside your name in the network.",
  },
  {
    name: "openToCollaborate",
    title: "Open to collaborate",
    description: "Adds a badge to your profile and search results.",
  },
  {
    name: "acceptsMentees",
    title: "Mentor first-time speakers",
    description: "Speakers can ask to be paired with you.",
  },
];

// "Organiser" and "Open to work" aren't among the API's tags: the app has its own labels for them.
export function badgesOf({ tags, openToWork, isOrganiser }: Profile): Profile["tags"] {
  return [
    ...(isOrganiser ? [{ id: "organiser", label: "Organiser" }] : []),
    ...tags,
    ...(openToWork ? [{ id: "work", label: "Open to work" }] : []),
  ];
}

export const profilePath = "/profile";
export const editProfilePath = "/profile/edit";
export const editTopicsPath = "/profile/topics";
export const photoPath = "/profile/photo";

export function visibilityOf(profile: Record<Visibility, boolean>): Record<Visibility, boolean> {
  const { showInNetwork, openToWork, openToCollaborate, acceptsMentees } = profile;
  return { showInNetwork, openToWork, openToCollaborate, acceptsMentees };
}

export function topicsOf({ topicIds, customTopics }: Profile, shared: readonly Topic[]): Topic[] {
  return [...shared, ...customTopics].filter(({ id }) => topicIds.includes(id));
}
