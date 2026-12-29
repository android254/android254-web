export type TopicCategory = "STACK" | "ARCHITECTURE" | "EMERGING";

export type Topic = {
  id: string;
  name: string;
  category?: TopicCategory | null;
  // Created by the member.
  isCustom?: boolean;
};

const categories: { category: TopicCategory; label: string }[] = [
  { category: "STACK", label: "Core Android & Kotlin" },
  { category: "ARCHITECTURE", label: "Architecture & systems" },
  { category: "EMERGING", label: "Advanced & emerging" },
];

export function topicGroups(topics: readonly Topic[]): { label: string; topics: Topic[] }[] {
  const known = categories.map(({ category }) => category as string);
  return [
    ...categories.map(({ category, label }) => ({
      label,
      topics: topics.filter((topic) => topic.category === category),
    })),
    {
      label: "More topics",
      topics: topics.filter(({ category }) => !known.includes(category ?? "")),
    },
  ].filter((group) => group.topics.length > 0);
}

// The backend's limits for a topic that a member creates.
export const TOPIC_NAME_MAX = 30;
export const OWN_TOPICS_MAX = 10;

// Upper and lower case, and extra spaces, don't make a different topic.
export function topicNamed(name: string, topics: readonly Topic[]): Topic | undefined {
  const key = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return topics.find((topic) => key(topic.name) === key(name));
}
