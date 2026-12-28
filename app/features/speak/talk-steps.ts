export type TalkStep = { path: string; label: string; title: string; subtitle: string };

export const talkSteps: readonly TalkStep[] = [
  {
    path: "/speak/pitch",
    label: "The pitch",
    title: "Got a code story? Share it.",
    subtitle: "Pitch your talk to the Kotlin Kenya and Android254 meetup in a few quick steps.",
  },
  {
    path: "/speak/content",
    label: "Content",
    title: "What will people learn?",
    subtitle: "Keep it punchy, practical and code-ready.",
  },
  {
    path: "/speak/experience",
    label: "Experience",
    title: "Your speaking experience",
    subtitle: "One quick question. There’s no wrong answer.",
  },
  {
    path: "/speak/materials",
    label: "Materials",
    title: "Add your materials",
    subtitle: "All optional. A demo repo helps the committee see your talk in action.",
  },
];
