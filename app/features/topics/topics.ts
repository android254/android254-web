export type TopicCategory = "STACK" | "ARCHITECTURE" | "EMERGING";

export type Topic = {
  id: string;
  name: string;
  category?: TopicCategory | null;
  // Created by the member.
  isCustom?: boolean;
};

// The backend's limits for a topic that a member creates.
export const TOPIC_NAME_MAX = 30;
export const OWN_TOPICS_MAX = 10;

// Upper and lower case, and extra spaces, don't make a different topic.
export function topicNamed(name: string, topics: readonly Topic[]): Topic | undefined {
  const key = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return topics.find((topic) => key(topic.name) === key(name));
}
