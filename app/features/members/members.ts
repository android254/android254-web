import type { Profile, ProfileLink } from "~/features/profile/profile";
import type { Topic } from "~/features/topics/topics";

export const membersPath = "/members";
export const memberPath = (id: string) => `${membersPath}/${encodeURIComponent(id)}`;

// The list, with a note that the member was blocked.
export const blockedPath = `${membersPath}?blocked=1`;

export const SEARCH_MAX = 80;

// What the API sends for any member. Never pass it to a page: it has more than the page shows.
export type Member = Omit<Profile, "homeChapterId" | "customTopics"> & {
  id: string;
  homeChapterId?: string | null;
  customTopics?: Topic[];
};

export type MemberFilter = "everyone" | "speaker" | "mentor" | "collaborate" | "work";

export const filters: readonly { value: MemberFilter; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "speaker", label: "Speakers" },
  { value: "mentor", label: "Mentors" },
  { value: "collaborate", label: "Open to collaborate" },
  { value: "work", label: "Open to work" },
];

export type MemberSearch = { query: string; filter: MemberFilter };

export function readSearch(params: URLSearchParams): MemberSearch {
  return {
    query: (params.get("q") ?? "").trim().slice(0, SEARCH_MAX),
    filter: filters.find(({ value }) => value === params.get("show"))?.value ?? "everyone",
  };
}

export const isSearching = ({ query, filter }: MemberSearch) =>
  query !== "" || filter !== "everyone";

export function searchPath({ query, filter }: MemberSearch, cursor: string | null = null): string {
  const params = new URLSearchParams({
    ...(query && { q: query }),
    ...(filter !== "everyone" && { show: filter }),
    ...(cursor && { cursor }),
  });
  return params.size > 0 ? `${membersPath}?${params}` : membersPath;
}

export type MemberRow = {
  id: string;
  name: string;
  avatarUrl: string | null;
  about: string;
  tags: { id: string; label: string }[];
  // The names of the topics the viewer follows too.
  inCommon: string[];
  otherTopics: string[];
};

export type MemberTalk = {
  sessionId: string;
  eventId: string;
  title: string;
  eventTitle: string;
  startsAt: string;
  minutes: number;
};

export type TalkRow = { id: string; eventId: string; title: string; when: string; about: string };

export type MemberDetails = MemberRow & {
  links: ProfileLink[];
  acceptsMentees: boolean;
};

const tagsOf = ({ tags, openToWork }: Member): MemberRow["tags"] => [
  ...tags,
  ...(openToWork ? [{ id: "work", label: "Open to work" }] : []),
];

const topicNames = ({ topicIds, customTopics = [] }: Member, shared: readonly Topic[]) =>
  [...shared, ...customTopics].filter(({ id }) => topicIds.includes(id));

export function toRow(member: Member, viewer: Member, topics: readonly Topic[]): MemberRow {
  const followed = topicNames(member, topics);
  const isShared = ({ id }: Topic) => viewer.topicIds.includes(id);
  return {
    id: member.id,
    name: member.displayName,
    avatarUrl: member.avatarUrl,
    about: [member.headline, member.location].filter(Boolean).join(" · "),
    tags: tagsOf(member),
    inCommon: followed.filter(isShared).map(({ name }) => name),
    otherTopics: followed.filter((topic) => !isShared(topic)).map(({ name }) => name),
  };
}

export function toDetails(
  member: Member,
  viewer: Member,
  topics: readonly Topic[],
  city: string | null,
): MemberDetails {
  return {
    ...toRow({ ...member, location: member.location || city }, viewer, topics),
    links: member.links,
    acceptsMentees: member.acceptsMentees,
  };
}

const NAMED_TOPICS = 2;

// What they share with the viewer, or else what they follow.
export function topicsLabel({
  inCommon,
  otherTopics,
}: Pick<MemberRow, "inCommon" | "otherTopics">): string | null {
  if (inCommon.length > 0) {
    const count = inCommon.length === 1 ? "1 shared topic" : `${inCommon.length} shared topics`;
    return `${count} · ${inCommon.slice(0, NAMED_TOPICS).join(", ")}`;
  }
  if (otherTopics.length === 0) return null;
  const more = otherTopics.length - NAMED_TOPICS;
  return `Follows ${otherTopics.slice(0, NAMED_TOPICS).join(", ")}${more > 0 ? ` and ${more} more` : ""}`;
}

const timeZone = "Africa/Nairobi";
const upcomingFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  month: "short",
  day: "numeric",
});
const pastFormat = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", year: "numeric" });

export function toTalkRow(talk: MemberTalk, now: Date): TalkRow {
  const starts = new Date(talk.startsAt);
  return {
    id: talk.sessionId,
    eventId: talk.eventId,
    title: talk.title,
    when:
      starts >= now
        ? `Upcoming · ${upcomingFormat.format(starts)}`
        : `Past · ${pastFormat.format(starts)}`,
    about: `${talk.eventTitle} · ${talk.minutes} min`,
  };
}
