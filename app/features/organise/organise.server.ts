import { redirect } from "react-router";
import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { isEventDay } from "~/features/meetup/calendar";
import { dateOf, dayOf, hoursOf, timeOf } from "~/features/meetup/meetup-dates.server";
import type { Profile } from "~/features/profile/profile";
import type { Chapter } from "~/features/profile/settings";
import type { Topic } from "~/features/topics/topics";
import { sharedTopics } from "~/features/topics/topics.server";
import type { ApiSession } from "./agenda";
import type { EventForm } from "./meetup-answers";
import type { ManagedEvent, ManagedMeetup, Organiser, Venue } from "./organise";

type Items<T> = { items: T[] };

const pathOf = (id: string) => `organiser/events/${encodeURIComponent(id)}`;

// For organisers. Anyone else is told that nothing is found.
// Return `headers` with the response, or refreshed sessions are lost.
export function openOrganiser(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  const post = (path: string) => call<unknown>(path, { method: "POST" });
  return {
    headers,
    events: () => call<Items<ManagedEvent>>("organiser/events"),
    event: (id: string) => call<ManagedEvent>(pathOf(id)),
    sessions: (id: string) => call<Items<ApiSession>>(`${pathOf(id)}/sessions`),
    create: (form: EventForm, copiedFromEventId: string | null, idempotencyKey: string) =>
      call<ManagedEvent>("organiser/events", {
        method: "POST",
        body: { ...form, copiedFromEventId },
        idempotencyKey,
      }),
    update: (id: string, form: EventForm) =>
      call<ManagedEvent>(pathOf(id), { method: "PUT", body: form }),
    savePoster: (id: string, poster: Blob) =>
      call<ManagedEvent>(`${pathOf(id)}/poster`, { method: "PUT", body: poster }),
    removePoster: (id: string) => call<ManagedEvent>(`${pathOf(id)}/poster`, { method: "DELETE" }),
    publish: (id: string) => post(`${pathOf(id)}/publish`),
    cancel: (id: string) => post(`${pathOf(id)}/cancel`),
    announce: (id: string) =>
      call<{ notifiedCount: number }>(`${pathOf(id)}/announce`, { method: "POST" }),
    remove: (id: string) => call<unknown>(pathOf(id), { method: "DELETE" }),

    // Everything there is to pick from in the form.
    async choices(): Promise<ApiResult<MeetupChoices>> {
      const [me, team, venues, chapters, topics] = await Promise.all([
        call<Profile & { id: string }>("me"),
        call<Items<Organiser>>("organiser/team"),
        call<Items<Venue>>("organiser/venues"),
        call<Items<Chapter>>("chapters"),
        sharedTopics(() => call<Items<Topic>>("topics")),
      ]);
      if (!me.ok) return me;
      if (!team.ok) return team;
      if (!venues.ok) return venues;
      if (!chapters.ok) return chapters;
      if (!topics.ok) return topics;
      return {
        ok: true,
        value: {
          team: team.value.items.filter(({ id }) => id !== me.value.id),
          venues: venues.value.items,
          chapters: chapters.value.items,
          topics: topics.value.filter(({ isCustom }) => !isCustom),
          homeChapterId: me.value.homeChapterId,
        },
      };
    },

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

export type MeetupChoices = {
  // Without the organiser who's asking, who is always one.
  team: Organiser[];
  venues: Venue[];
  chapters: Chapter[];
  topics: Topic[];
  homeChapterId: string | null;
};

// The address that calendar apps read every published meetup from.
export const calendarFeedOf = ({ supabase }: SiteConfig) =>
  supabase && new URL("/functions/v1/calendar/meetups.ics", supabase.url).href;

export function toMeetup(event: ManagedEvent): ManagedMeetup {
  const { startsAt, endsAt, location, status } = event;
  const isOver = Date.parse(endsAt) <= Date.now();
  const venue = location.type === "IN_PERSON" ? location.venue : null;
  const day = dayOf(startsAt);
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    isToday: isEventDay(event, new Date()),
    stage:
      status === "CANCELLED"
        ? "cancelled"
        : status === "DRAFT"
          ? "draft"
          : isOver
            ? "past"
            : "upcoming",
    startsAt,
    date: `${day.weekday} ${dateOf(startsAt)}`,
    time: `${hoursOf(startsAt, endsAt)} EAT`,
    starts: `${timeOf(startsAt)} EAT`,
    day,
    venue: venue && `${venue.name}, ${venue.address}`,
    venueName: venue && venue.name,
    capacity: event.capacity,
    goingCount: event.goingCount,
    posterUrl: event.coverImageUrl,
    topics: event.topics,
    organisers: event.organisers,
    isAnnounced: event.announcedAt !== null,
    canRun: event.canRun,
  };
}
