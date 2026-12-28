import { OWN_TOPICS_MAX, TOPIC_NAME_MAX, topicNamed, type Topic } from "~/features/topics/topics";

export const TOPICS_MAX = 50;
export const NAME_INVALID = "Use 2 to 30 letters or numbers, and no links";

const TOPIC_NAME_MIN = 2;
// Marks a topic that isn't saved yet, where a saved one has its ID.
const NEW = "new:";

// The topics that are ticked. New ones have an ID made from their name.
export function readTopics(form: FormData): string[] {
  return [...new Set(form.getAll("topic").filter((value) => typeof value === "string"))];
}

// A name that's typed but not added yet is saved too, so it counts.
export function isTopicsChanged(saved: readonly string[], form: FormData): boolean {
  const picked = readTopics(form);
  const typed = String(form.get("newTopic") ?? "").trim();
  return typed !== "" || picked.length !== saved.length || picked.some((id) => !saved.includes(id));
}

export function newTopicsIn(ids: readonly string[]): Topic[] {
  return ids
    .filter((id) => id.startsWith(NEW))
    .map((id) => ({ id, name: id.slice(NEW.length), isCustom: true }));
}

export function toTopicsUpdate(ids: readonly string[]) {
  return {
    topicIds: ids.filter((id) => !id.startsWith(NEW)),
    newTopics: newTopicsIn(ids).map(({ name }) => name),
  };
}

// A name that's already listed picks that topic. `listed` has everything on the page.
export function addTopic(
  typed: string,
  picked: readonly string[],
  listed: readonly Topic[],
): { topic: Topic } | { error: string } {
  const name = typed.trim().replace(/\s+/g, " ");
  if (!name) return { error: "Type a name for your topic" };
  const existing = topicNamed(name, listed);
  if (existing) return { topic: existing };
  const isValid =
    name.length >= TOPIC_NAME_MIN && name.length <= TOPIC_NAME_MAX && /[\p{L}\p{N}]/u.test(name);
  if (!isValid) return { error: NAME_INVALID };
  const own = listed.filter(({ id, isCustom }) => isCustom && picked.includes(id));
  if (own.length >= OWN_TOPICS_MAX) {
    return { error: `You can create up to ${OWN_TOPICS_MAX} topics. Remove one to add another.` };
  }
  return { topic: { id: NEW + name, name, isCustom: true } };
}
