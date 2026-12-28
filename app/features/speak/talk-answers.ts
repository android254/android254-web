import { formats, isPanelComplete, levels, type Talk, type Topic } from "./talk";
import { isMonth } from "./talk-months";
import { stepsFor, type StepName } from "./talk-steps";

export const TITLE_MAX = 65;
export const ABSTRACT_MAX = 600;
export const TRACKS_MAX = 3;
export const TAKEAWAYS_MAX = 3;
// The backend's limits for a topic that a member creates.
export const TOPIC_NAME_MAX = 30;
export const OWN_TOPICS_MAX = 10;

export type TalkField =
  | "search"
  | "newTopic"
  | "title"
  | "topicIds"
  | "preferredMonth"
  | "abstract"
  | "outline"
  | "level"
  | "slides"
  | "repo";
export type TalkErrors = Partial<Record<TalkField, string>>;
export type TalkAnswers = Partial<Omit<Talk, "id" | "panelists" | "status">>;

const LINK = /^https?:\/\/\S+$/i;
const LINK_WITHOUT_SCHEME = /^[\w-]+(\.[\w-]+)+(\/\S*)?$/;

export function readAnswers(step: StepName, form: FormData): TalkAnswers {
  const text = (name: string) => {
    const value = form.get(name);
    // Browsers send line breaks as two characters, which would count twice.
    return typeof value === "string" ? value.replaceAll("\r\n", "\n").trim() : "";
  };
  const list = (name: string) => form.getAll(name).filter((value) => typeof value === "string");

  switch (step) {
    case "pitch":
      return {
        title: text("title"),
        format: formats.find(({ value }) => value === text("format"))?.value ?? "FULL_SESSION",
        topicIds: list("topic"),
        // The form leaves it out when the months can't be loaded, and the saved one stays.
        ...(form.has("month") && {
          preferredMonth: isMonth(text("month")) ? text("month") : null,
        }),
      };
    case "panel":
      return { ownRole: text("ownRole") === "MODERATOR" ? "MODERATOR" : "PANELIST" };
    case "content":
      return {
        abstract: text("abstract"),
        outline: list("takeaway")
          .map((takeaway) => takeaway.trim())
          .filter(Boolean)
          .join("\n"),
        level: levels.find(({ value }) => value === text("level"))?.value ?? null,
      };
    case "experience":
      switch (text("experience")) {
        case "first":
          return { isFirstTimeSpeaker: true, priorSpeaking: "" };
        case "before":
          return { isFirstTimeSpeaker: false, priorSpeaking: text("priorSpeaking") };
        default:
          return {};
      }
    case "materials": {
      const [slides, repo] = [withScheme(text("slides")), withScheme(text("repo"))];
      return { materialLinks: repo ? [slides, repo] : slides ? [slides] : [] };
    }
  }
}

// The app's rules and wording.
export function findErrors(step: StepName, answers: TalkAnswers): TalkErrors {
  const errors: TalkErrors = {};
  switch (step) {
    case "pitch": {
      const { title = "", topicIds = [] } = answers;
      if (!title || title.length > TITLE_MAX) {
        errors.title = `Enter a talk title, up to ${TITLE_MAX} characters`;
      }
      if (topicIds.length === 0) errors.topicIds = "Pick at least one track";
      if (topicIds.length > TRACKS_MAX) errors.topicIds = `Pick up to ${TRACKS_MAX} tracks`;
      break;
    }
    case "content": {
      const { abstract = "", outline, level } = answers;
      if (!abstract || abstract.length > ABSTRACT_MAX) {
        errors.abstract = `Write an abstract, up to ${ABSTRACT_MAX} characters`;
      }
      if (!outline) errors.outline = "Add at least one takeaway";
      if (!level) errors.level = "Choose an audience level";
      break;
    }
    case "materials": {
      const [slides, repo] = answers.materialLinks ?? [];
      const message = "Enter a link that starts with http:// or https://";
      if (slides && !LINK.test(slides)) errors.slides = message;
      if (repo && !LINK.test(repo)) errors.repo = message;
      break;
    }
    case "panel":
    case "experience":
  }
  return errors;
}

export function isStepDone(step: StepName, talk: Talk): boolean {
  if (step === "panel") return isPanelComplete(talk);
  return Object.keys(findErrors(step, talk)).length === 0;
}

export function firstUnfinishedStep(talk: Talk): StepName | undefined {
  return stepsFor(talk.format).find(({ name }) => !isStepDone(name, talk))?.name;
}

const steps: Record<string, StepName> = {
  title: "pitch",
  format: "pitch",
  topicIds: "pitch",
  preferredMonth: "pitch",
  abstract: "content",
  outline: "content",
  level: "content",
  panelists: "panel",
};

// A month can pass, or be closed, after someone chose it.
export function findMonthError(
  { preferredMonth }: TalkAnswers,
  openMonths: readonly string[],
): TalkErrors {
  if (!preferredMonth || openMonths.length === 0 || openMonths.includes(preferredMonth)) return {};
  return { preferredMonth: "This month isn’t open any more. Choose another." };
}

// Upper and lower case, and extra spaces, don't make a different topic.
export function topicNamed(name: string, topics: readonly Topic[]): Topic | undefined {
  const key = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return topics.find((topic) => key(topic.name) === key(name));
}

// The step that asks for a field the backend refused.
export function stepOf(field: string | null): StepName | undefined {
  return steps[field ?? ""];
}

function withScheme(link: string): string {
  return LINK_WITHOUT_SCHEME.test(link) ? `https://${link}` : link;
}
