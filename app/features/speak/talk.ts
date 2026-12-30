export type TalkFormat = "LIGHTNING" | "FULL_SESSION" | "WORKSHOP" | "PANEL";

export type TalkStatus =
  | { type: "DRAFT"; lastSavedAt: string }
  | { type: "SUBMITTED"; at: string; editedAt?: string | null }
  // `slot` is null until the organisers place the talk in a meetup.
  | {
      type: "ACCEPTED";
      submittedAt: string;
      slot?: { sessionId: string; startsAt: string } | null;
    }
  | { type: "DECLINED"; submittedAt: string };

export type PanelRole = "MODERATOR" | "PANELIST";

export type PanelMember = {
  id: string;
  displayName: string;
  headline?: string | null;
  avatarUrl: string | null;
};

export type PanelInvite = {
  member: PanelMember;
  role: PanelRole;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
};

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
  panelists: PanelInvite[];
  // The part the author plays on a panel.
  ownRole: PanelRole;
  // Such as "2027-03", or null for any month.
  preferredMonth: string | null;
  status: TalkStatus;
};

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
    ownRole: "PANELIST",
    preferredMonth: null,
    status: { type: "DRAFT", lastSavedAt: "" },
  };
}

// Sent, and still open to changes.
export function isSent({ status }: Talk): boolean {
  return status.type === "SUBMITTED";
}

// Where an accepted talk is on the programme.
export const sessionIdOf = ({ status }: Talk): string | null =>
  status.type === "ACCEPTED" ? (status.slot?.sessionId ?? null) : null;

// The session of a talk that has been given, whose feedback the speaker can read.
export function givenSessionId({ status }: Talk, now: number): string | null {
  if (status.type !== "ACCEPTED" || !status.slot) return null;
  return Date.parse(status.slot.startsAt) <= now ? status.slot.sessionId : null;
}

export function isActive({ status }: PanelInvite): boolean {
  return status === "PENDING" || status === "ACCEPTED";
}

// One moderator, who can be the author, and two to four invited speakers.
export function isPanelComplete({ panelists, ownRole }: Talk): boolean {
  const active = panelists.filter(isActive);
  const roles = [ownRole, ...active.map(({ role }) => role)];
  const moderators = roles.filter((role) => role === "MODERATOR").length;
  return active.length >= 2 && active.length <= 4 && moderators === 1;
}
