import { data, redirect } from "react-router";
import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { dateIn } from "~/features/meetup/calendar";
import { hoursOf, timeOf } from "~/features/meetup/meetup-dates.server";
import { phaseOf } from "~/features/meetup/session-phase";
import type { Member } from "~/features/members/members";
import {
  agendaPath,
  formatLabels,
  type Agenda,
  type AgendaItem,
  type ApiSession,
  type TimesPreview,
} from "./agenda";
import type { BreakForm, SessionForm } from "./agenda-answers";
import type { ManagedEvent } from "./organise";

type Items<T> = { items: T[] };
type ApiTimes = { endsAt: string; items: Pick<ApiSession, "id" | "startsAt" | "endsAt">[] };

export type NewTimes = {
  startsAt: string;
  endsAt: string;
  previousStartsAt: string;
  previousEndsAt: string;
  moveLater: boolean;
};

export type Programme = { event: ManagedEvent; sessions: ApiSession[] };

const SPEAKERS_FOUND = "8";

// For a meetup's organisers. The backend checks every call.
// Return `headers` with the response, or refreshed sessions are lost.
export function openAgenda(request: Request, config: SiteConfig, eventId: string) {
  const { headers, call } = openApi(request, config);
  const event = `organiser/events/${encodeURIComponent(eventId)}`;
  const session = (id: string) => `${event}/sessions/${encodeURIComponent(id)}`;
  const pause = (id: string) => `${event}/breaks/${encodeURIComponent(id)}`;
  const change = (path: string, method: "PUT" | "POST" | "DELETE", body?: object) =>
    call<Items<ApiSession>>(path, { method, body: body && { ...body } });

  const programme = async (): Promise<ApiResult<Programme>> => {
    const [found, sessions] = await Promise.all([
      call<ManagedEvent>(event),
      call<Items<ApiSession>>(`${event}/sessions`),
    ]);
    if (!found.ok) return found;
    if (!sessions.ok) return sessions;
    return { ok: true, value: { event: found.value, sessions: sessions.value.items } };
  };

  // The backend works the new times out, so they're the ones it would save.
  const preview = async (path: string, body: object): Promise<ApiResult<TimesPreview>> => {
    const [current, times] = await Promise.all([
      programme(),
      call<ApiTimes>(path, { method: "PUT", body: { ...body, preview: true } }),
    ]);
    if (!current.ok) return current;
    if (!times.ok) return times;
    return { ok: true, value: toPreview(current.value, times.value) };
  };

  return {
    headers,
    programme,
    addSession: (form: SessionForm, idempotencyKey: string) =>
      call<unknown>(`${event}/sessions`, { method: "POST", body: { ...form }, idempotencyKey }),
    saveSession: (id: string, form: SessionForm) => change(session(id), "PUT", form),
    addBreak: (form: BreakForm, idempotencyKey: string) =>
      call<unknown>(`${event}/breaks`, { method: "POST", body: { ...form }, idempotencyKey }),
    saveBreak: (id: string, form: BreakForm) => change(pause(id), "PUT", form),
    remove: (id: string, isBreak: boolean) => change((isBreak ? pause : session)(id), "DELETE"),
    place: (id: string, next: { before: string } | { after: string }) =>
      change(`${session(id)}/place`, "POST", next),

    start: (sessionId: string, moveTimes: boolean) =>
      change(`${event}/on-now`, "PUT", { sessionId, moveTimes }),
    previewStart: (sessionId: string, moveTimes: boolean) =>
      preview(`${event}/on-now`, { sessionId, moveTimes }),
    followPlan: () => change(`${event}/on-now`, "DELETE"),
    changeTimes: (id: string, times: NewTimes) => change(`${session(id)}/times`, "PUT", times),
    previewTimes: (id: string, times: NewTimes) => preview(`${session(id)}/times`, times),

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

function toPreview({ event, sessions }: Programme, { endsAt, items }: ApiTimes): TimesPreview {
  const changes = items.flatMap((item) => {
    const old = sessions.find(({ id }) => id === item.id);
    if (!old) return [];
    const [before, after] = [old, item].map((it) => hoursOf(it.startsAt, it.endsAt));
    return before && after && before !== after
      ? [{ id: old.id, title: old.title, before, after }]
      : [];
  });
  const isLater = Date.parse(endsAt) > Date.parse(event.endsAt);
  return { changes, meetupEnds: isLater ? timeOf(endsAt) : null };
}

const isOver = ({ endsAt }: ManagedEvent, now: Date) => Date.parse(endsAt) <= now.getTime();

export const isOpen = (event: ManagedEvent, now: Date) =>
  event.status === "DRAFT" || (event.status === "SCHEDULED" && !isOver(event, now));

// The same rules as the app. The backend has the last word on each of them.
export function toAgenda({ event, sessions }: Programme, now: Date): Agenda {
  const open = isOpen(event, now);
  const isRunning =
    open &&
    event.status === "SCHEDULED" &&
    (Date.parse(event.startsAt) <= now.getTime() ||
      dateIn(event.startsAt) === dateIn(now.toISOString()));
  // Nothing in a draft has started, whatever its times say.
  const isAhead = ({ startsAt }: ApiSession) =>
    event.status === "DRAFT" || Date.parse(startsAt) > now.getTime();
  const nextId = isRunning && sessions.find((it) => phaseOf(it, now) === "UPCOMING")?.id;

  const items = sessions.map((session, index): AgendaItem => {
    const { id, title, format, startsAt, endsAt, stage, room, speakers } = session;
    const phase = phaseOf(session, now);
    const isBreak = format === "BREAK";
    const above = sessions[index - 1];
    const below = sessions[index + 1];
    const live = isRunning && phase === "LIVE" ? (stage ? "started" : "planned") : null;
    return {
      id,
      title,
      isBreak,
      time: hoursOf(startsAt, endsAt),
      details: isBreak
        ? ""
        : [formatLabels[format], room, speakers.map(({ name }) => name).join(", ")]
            .filter(Boolean)
            .join(" · "),
      live,
      isNext: id === nextId,
      above: open && above && isAhead(above) ? above.id : null,
      below: open && below && isAhead(session) ? below.id : null,
      canEdit: open && (!isBreak || event.status === "DRAFT" || Date.parse(endsAt) > now.getTime()),
      canStart: isRunning && live !== "started",
      canChangeTimes: open && (!isRunning || phase !== "ENDED"),
    };
  });
  return {
    meetup: { id: event.id, title: event.title },
    items,
    isOpen: open,
    canRun: event.canRun,
    isRunning,
    isPicked: isRunning && sessions.some(({ stage }) => stage !== null),
  };
}

export const problemFor = (reason: string) =>
  reason === "signedOut" ? "signedOut" : reason === "unavailable" ? "failed" : "changed";

type OpenAgenda = ReturnType<typeof openAgenda>;

// What every page about the agenda needs. Null when it couldn't be loaded.
export async function requireProgramme(agenda: OpenAgenda, path: string) {
  const programme = await agenda.programme();
  if (programme.ok) return programme.value;
  if (programme.reason === "signedOut") throw agenda.signIn(path);
  if (programme.reason === "notFound") throw data(null, { status: 404, headers: agenda.headers });
  return null;
}

// For pages that change it. Anyone who can't goes back to the agenda, which says why.
export async function requireChangeable(agenda: OpenAgenda, eventId: string, path: string) {
  const programme = await requireProgramme(agenda, path);
  if (programme && !(programme.event.canRun && isOpen(programme.event, new Date()))) {
    throw redirect(agendaPath(eventId), { headers: agenda.headers });
  }
  return programme;
}

// Null when the search failed.
export async function findMembers(request: Request, config: SiteConfig, query: string) {
  const { headers, call } = openApi(request, config);
  const params = new URLSearchParams({ q: query, limit: SPEAKERS_FOUND });
  const found = query ? await call<Items<Member>>(`members/directory?${params}`) : null;
  if (!found) return { headers, found: [] };
  const members =
    found.ok &&
    found.value.items.map(({ id, displayName, headline, avatarUrl }) => ({
      id,
      name: displayName,
      headline,
      photoUrl: avatarUrl,
    }));
  return { headers, found: members || null };
}

// A break can go anywhere that hasn't started yet.
export function placesForBreak({ event, sessions }: Programme, now: Date) {
  const isAhead = (session: ApiSession | undefined) =>
    event.status === "DRAFT" || !session || Date.parse(session.startsAt) > now.getTime();
  return {
    canComeFirst: isAhead(sessions[0]),
    places: sessions
      .filter((_, index) => isAhead(sessions[index + 1]))
      .map(({ id, title, startsAt, endsAt }) => ({ id, title, time: hoursOf(startsAt, endsAt) })),
  };
}
