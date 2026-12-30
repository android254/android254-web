import { data, redirect } from "react-router";
import type { ApiFailure, ApiResult } from "~/core/api.server";
import { problemOf } from "~/features/editing/problems";
import { hoursOf } from "~/features/meetup/meetup-dates.server";
import { dateIn, timeIn } from "~/features/meetup/calendar";
import { agendaPath, type ApiSession } from "./agenda";
import {
  clashWith,
  readBreak,
  readSession,
  readTimes,
  sessionErrorsFor,
  toBreakForm,
  toNewTimes,
  toSessionForm,
  type BreakForm,
  type SessionForm,
} from "./agenda-answers";
import { requireChangeable, toAgenda, type openAgenda } from "./agenda.server";
import type { AgendaDone } from "./agenda-page";
import type { BreakFormResult } from "./break-form";
import type { SessionFormResult } from "./session-form";
import type { PreviewResult, TimesProblem, TimesResult } from "./times-page";

type Agenda = ReturnType<typeof openAgenda>;

const backTo = ({ headers }: Agenda, eventId: string, done: AgendaDone) =>
  redirect(`${agendaPath(eventId)}?${new URLSearchParams({ done })}`, { headers });

const isOutOfDate = ({ reason }: ApiFailure) => reason === "conflict" || reason === "notFound";

// Adding and editing only differ in how the answers are sent.
export async function saveSession(
  form: FormData,
  agenda: Agenda,
  eventId: string,
  sessionId: string | null,
  send: (answers: SessionForm) => Promise<ApiResult<unknown>>,
) {
  const answers = readSession(form);
  const stay = (result: SessionFormResult, status: number) =>
    data<SessionFormResult>({ answers, ...result }, { status, headers: agenda.headers });

  const programme = await agenda.programme();
  if (!programme.ok) return stay({ problem: problemOf(programme.reason) }, 503);
  const { event, sessions } = programme.value;
  const saved = sessions.find(({ id }) => id === sessionId);
  const checked = toSessionForm(answers, event, saved && dateIn(saved.startsAt));
  if (!checked.ok) return stay({ errors: checked.errors }, 422);

  const sent = await send(checked.form);
  if (sent.ok) return backTo(agenda, eventId, "saved");
  if (isOutOfDate(sent)) return backTo(agenda, eventId, "changed");
  const errors =
    sent.field === "overlap"
      ? { start: overlapWith(clashWith(checked.form, sessions, sessionId ?? undefined)) }
      : sent.reason === "invalid" && sessionErrorsFor(sent.field);
  return errors ? stay({ errors }, 422) : stay({ problem: problemOf(sent.reason) }, 503);
}

const overlapWith = (other: ApiSession | undefined) =>
  other
    ? `“${other.title}” is on then, ${hoursOf(other.startsAt, other.endsAt)}`
    : "Another session is on then";

export async function saveBreak(
  form: FormData,
  agenda: Agenda,
  eventId: string,
  send: (answers: BreakForm) => Promise<ApiResult<unknown>>,
) {
  const answers = readBreak(form);
  const stay = (result: BreakFormResult, status: number) =>
    data<BreakFormResult>({ answers, ...result }, { status, headers: agenda.headers });
  const checked = toBreakForm(answers);
  if (!checked.ok) return stay({ errors: checked.errors }, 422);
  const sent = await send(checked.form);
  if (sent.ok) return backTo(agenda, eventId, "saved");
  if (isOutOfDate(sent)) return backTo(agenda, eventId, "changed");
  if (sent.reason === "invalid") {
    const errors =
      sent.field === "minutes"
        ? { minutes: "Pick how long it lasts" }
        : { title: "Use a different name" };
    return stay({ errors }, 422);
  }
  return stay({ problem: problemOf(sent.reason) }, 503);
}

const timesProblemOf = ({ reason, field }: ApiFailure): TimesProblem =>
  field === "overlap" ? "overlap" : reason === "unavailable" ? "failed" : "notAccepted";

const timesMessages: Record<TimesProblem, string> = {
  overlap: "That’s when something else is on. Pick another time, or move everything after it.",
  notAccepted: "That time doesn’t work. Pick one that hasn’t passed, once the doors are open.",
  failed: "Check your connection and try again.",
};

export async function saveTimes(
  form: FormData,
  agenda: Agenda,
  eventId: string,
  sessionId: string,
) {
  const { headers } = agenda;
  const answers = readTimes(form);
  const { start, end, moveLater } = answers;
  const isPreview = form.get("intent") === "preview";
  const stay = (result: TimesResult, status: number) =>
    data<TimesResult>({ answers: { start, end, moveLater }, ...result }, { status, headers });

  const checked = toNewTimes(answers);
  if (isPreview) {
    if (!checked.ok) return data<PreviewResult>({ previewProblem: "notAccepted" }, { headers });
    return data(toPreviewResult(await agenda.previewTimes(sessionId, checked.times)), { headers });
  }
  if (!checked.ok) return stay({ errors: checked.errors }, 422);
  const sent = await agenda.changeTimes(sessionId, checked.times);
  if (sent.ok) return backTo(agenda, eventId, "times");
  if (isOutOfDate(sent)) return backTo(agenda, eventId, "changed");
  if (sent.reason === "invalid") {
    const message = timesMessages[timesProblemOf(sent)];
    return stay({ errors: sent.field === "startsAt" ? { start: message } : { end: message } }, 422);
  }
  return stay({ problem: problemOf(sent.reason) }, 503);
}

export async function startSession(
  form: FormData,
  agenda: Agenda,
  eventId: string,
  sessionId: string,
) {
  const { headers } = agenda;
  const moveLater = form.get("moveLater") === "on";
  if (form.get("intent") === "preview") {
    return data(toPreviewResult(await agenda.previewStart(sessionId, moveLater)), { headers });
  }
  const sent = await agenda.start(sessionId, moveLater);
  if (sent.ok) return backTo(agenda, eventId, "started");
  if (sent.reason === "signedOut" || sent.reason === "unavailable") {
    return data<TimesResult>({ problem: problemOf(sent.reason) }, { status: 503, headers });
  }
  return backTo(agenda, eventId, "changed");
}

type Preview = Awaited<ReturnType<Agenda["previewStart"]>>;

export const toPreviewResult = (preview: Preview): PreviewResult =>
  preview.ok ? { preview: preview.value } : { previewProblem: timesProblemOf(preview) };

// What's being started or changed. Null when it couldn't be loaded.
export async function loadTimes(
  agenda: Agenda,
  eventId: string,
  itemId: string,
  allowed: "canStart" | "canChangeTimes",
  path: string,
) {
  const programme = await requireChangeable(agenda, eventId, path);
  if (!programme) return null;
  const { meetup, items } = toAgenda(programme, new Date());
  const item = items.find(({ id }) => id === itemId);
  const session = programme.sessions.find(({ id }) => id === itemId);
  if (!session || !item?.[allowed]) throw backTo(agenda, eventId, "changed");
  const { title, startsAt, endsAt } = session;
  return {
    meetup,
    item: {
      title,
      startsAt,
      endsAt,
      start: timeIn(startsAt),
      end: timeIn(endsAt),
      canMoveStart: item.live !== "started",
    },
  };
}
