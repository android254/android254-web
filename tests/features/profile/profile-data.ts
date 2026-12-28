import type { Profile } from "~/features/profile/profile";
import type { Topic } from "~/features/topics/topics";

export const topics: Topic[] = [
  { id: "top_compose", name: "Jetpack Compose", category: "STACK" },
  { id: "top_kmp", name: "Kotlin Multiplatform", category: "STACK" },
  { id: "top_room", name: "Room & SQLDelight", category: "ARCHITECTURE" },
];

export const profile: Profile = {
  displayName: "Zawadi Ochieng",
  githubHandle: "zawadi",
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
