import type { Profile } from "~/features/profile/profile";
import type { Activity } from "~/features/profile/activity";
import type { Chapter } from "~/features/profile/settings";
import type { Topic } from "~/features/topics/topics";

export const topics: Topic[] = [
  { id: "top_compose", name: "Jetpack Compose", category: "STACK" },
  { id: "top_kmp", name: "Kotlin Multiplatform", category: "STACK" },
  { id: "top_room", name: "Room & SQLDelight", category: "ARCHITECTURE" },
];

export const profile: Profile = {
  displayName: "Zawadi Ochieng",
  githubHandle: "zawadi",
  homeChapterId: "chp_nairobi",
  avatarUrl: null,
  headline: "Android engineer",
  bio: "Kept as it was",
  location: "Nairobi",
  links: [
    { type: "GITHUB", url: "https://github.com/zawadi" },
    { type: "LINKEDIN", url: "https://www.linkedin.com/in/zawadi" },
  ],
  topicIds: ["top_compose", "top_own"],
  customTopics: [{ id: "top_own", name: "Ktor plugins", isCustom: true }],
  tags: [{ id: "mentor", label: "Mentor" }],
  showInNetwork: true,
  openToWork: false,
  openToCollaborate: false,
  acceptsMentees: true,
};

export const chapters: Chapter[] = [
  { id: "chp_nairobi", name: "Nairobi", city: "Nairobi", kind: "CITY" },
  { id: "chp_mombasa", name: "Mombasa", city: "Mombasa", kind: "CITY" },
  { id: "chp_online", name: "Online", city: null, kind: "ONLINE" },
];

export const activity: Activity = {
  season: 2027,
  meetupsAttended: 8,
  sessionsAttended: 21,
  topicsExplored: 12,
  mentorship: { mentorCount: 1, requestCount: 2 },
  badges: [
    {
      id: "first_meetup",
      name: "First meetup",
      description: "Attended your first meetup",
      icon: "EVENT",
      earnedAt: "2027-01-23T10:00:00Z",
    },
    {
      id: "first_talk",
      name: "First talk",
      description: "Give your first talk",
      icon: "MIC",
      earnedAt: null,
    },
  ],
};
