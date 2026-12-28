import type { IconName } from "~/ui/icon";

export type Badge = {
  id: string;
  name: string;
  description: string;
  icon: string;
  // Null while it's locked.
  earnedAt: string | null;
};

export type Activity = {
  season: number;
  meetupsAttended: number;
  sessionsAttended: number;
  topicsExplored: number;
  mentorship: { mentorCount: number; requestCount: number };
  badges: Badge[];
};

const icons: Record<string, IconName> = {
  EVENT: "event",
  BOLT: "bolt",
  TRENDING_UP: "trendingUp",
  MIC: "mic",
  SCHOOL: "school",
  GROUPS: "groups",
};

export const badgeIcon = (icon: string): IconName => icons[icon] ?? "rocket";

const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;

export function mentorshipSummary({ mentorCount, requestCount }: Activity["mentorship"]): string {
  const parts = [
    mentorCount > 0 && count(mentorCount, "mentor", "mentors"),
    requestCount > 0 && count(requestCount, "request", "requests"),
  ];
  return parts.filter(Boolean).join(" · ") || "No mentorships yet";
}
