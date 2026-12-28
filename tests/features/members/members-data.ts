import type { Member } from "~/features/members/members";
import { profile } from "../profile/profile-data";

export const viewer: Member = {
  ...profile,
  id: "me",
  topicIds: ["top_compose", "top_kmp"],
  customTopics: [],
};

export function member(changes: Partial<Member> = {}): Member {
  return {
    ...profile,
    id: "m1",
    displayName: "Amani Kimani",
    headline: "Staff mobile engineer",
    location: null,
    topicIds: ["top_kmp", "top_compose", "top_own"],
    ...changes,
  };
}
