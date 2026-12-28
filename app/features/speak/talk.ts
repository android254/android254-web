export type TalkFormat = "LIGHTNING" | "FULL_SESSION" | "WORKSHOP" | "PANEL";

export type TalkStatus =
  | { type: "DRAFT"; lastSavedAt: string }
  | { type: "SUBMITTED"; at: string }
  | { type: "ACCEPTED" | "DECLINED"; submittedAt: string };

export type Talk = {
  id: string;
  title: string;
  format: TalkFormat;
  abstract: string;
  // The takeaways, one per line.
  outline: string;
  level: string | null;
  topicIds: string[];
  priorSpeaking: string;
  isFirstTimeSpeaker: boolean;
  // The slide deck, then the demo repo. A missing slide deck is "".
  materialLinks: string[];
  panelists: { status: string }[];
  status: TalkStatus;
};

export type Topic = { id: string; name: string };

export const formats: readonly {
  value: TalkFormat;
  title: string;
  description: string;
  minutes: number;
}[] = [
  {
    value: "LIGHTNING",
    title: "Lightning talk",
    description: "A quick hack, tool recap or library peek.",
    minutes: 15,
  },
  {
    value: "FULL_SESSION",
    title: "Full session",
    description: "A standard engineering talk with time for questions.",
    minutes: 35,
  },
  {
    value: "WORKSHOP",
    title: "Workshop",
    description: "A hands-on, guided live-coding lab.",
    minutes: 60,
  },
  {
    value: "PANEL",
    title: "Panel discussion",
    description: "A moderator and two to four panelists. Everyone accepts an invite before review.",
    minutes: 45,
  },
];

export const levels = [
  { value: "BEGINNER", label: "Introductory" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

export function newTalk(id: string): Talk {
  return {
    id,
    title: "",
    format: "FULL_SESSION",
    abstract: "",
    outline: "",
    level: null,
    topicIds: [],
    priorSpeaking: "",
    isFirstTimeSpeaker: false,
    materialLinks: [],
    panelists: [],
    status: { type: "DRAFT", lastSavedAt: "" },
  };
}

export function needsPanelists(talk: Talk): boolean {
  const active = talk.panelists.filter(
    ({ status }) => status === "PENDING" || status === "ACCEPTED",
  );
  return talk.format === "PANEL" && active.length < 2;
}
