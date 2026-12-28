import type { TalkFormat } from "./talk";

export type StepName = "pitch" | "panel" | "content" | "experience" | "materials";
export type TalkStep = { name: StepName; label: string; title: string; subtitle: string };

export const talkSteps: readonly TalkStep[] = [
  {
    name: "pitch",
    label: "The pitch",
    title: "Got a code story? Share it.",
    subtitle: "Pitch your talk to the Kotlin Kenya and Android254 meetup in a few quick steps.",
  },
  {
    name: "panel",
    label: "Panel speakers",
    title: "Who’s on the panel?",
    subtitle: "Invite 2 to 4 speakers. Everyone accepts before the panel goes to review.",
  },
  {
    name: "content",
    label: "Content",
    title: "What will people learn?",
    subtitle: "Keep it punchy, practical and code-ready.",
  },
  {
    name: "experience",
    label: "Experience",
    title: "Your speaking experience",
    subtitle: "One quick question. There’s no wrong answer.",
  },
  {
    name: "materials",
    label: "Materials",
    title: "Add your materials",
    subtitle: "All optional. A demo repo helps the committee see your talk in action.",
  },
];

// As in the app, a panel asks for its speakers instead of the author's experience.
export function stepsFor(format: TalkFormat): TalkStep[] {
  const leftOut = format === "PANEL" ? "experience" : "panel";
  return talkSteps.filter(({ name }) => name !== leftOut);
}

export const talksPath = "/speak/talks";

export function stepPath(step: StepName, talkId: string): string {
  return `/speak/${step}?${new URLSearchParams({ talk: talkId })}`;
}

export function talkPath(talkId: string): string {
  return `${talksPath}?${new URLSearchParams({ talk: talkId })}`;
}

export function submittedPath(talkId: string): string {
  return `/speak/submitted?${new URLSearchParams({ talk: talkId })}`;
}
