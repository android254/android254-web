import { redirect } from "react-router";
import { openApi } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { dateIn } from "~/features/meetup/calendar";
import { dayOf, timeOf } from "~/features/meetup/meetup-dates.server";
import type { ManagedEvent } from "~/features/organise/organise";
import type { Update } from "./updates";

export type ApiUpdate = { id: string; text: string; sentAt: string };

// Return `headers` with the response, or refreshed sessions are lost.
export function openUpdates(request: Request, config: SiteConfig, eventId: string) {
  const { headers, call } = openApi(request, config);
  const id = encodeURIComponent(eventId);
  const event = `organiser/events/${id}`;
  return {
    headers,
    // Newest first. None for someone who isn't going, and none when they couldn't be loaded.
    async read(): Promise<Update[]> {
      const updates = await call<{ items: ApiUpdate[] }>(`events/${id}/updates`);
      return updates.ok ? toUpdates(updates.value.items, new Date()) : [];
    },
    event: () => call<ManagedEvent>(event),
    // With how many people the next one goes to.
    sent: () => call<{ items: ApiUpdate[]; audienceCount: number }>(`${event}/updates`),
    send: (text: string, idempotencyKey: string) =>
      call<{ notifiedCount: number }>(`${event}/updates`, {
        method: "POST",
        body: { text },
        idempotencyKey,
      }),
    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

export const toUpdates = (updates: readonly ApiUpdate[], now: Date): Update[] =>
  updates.map(({ id, text, sentAt }) => {
    const { weekday, date, month } = dayOf(sentAt);
    const isToday = dateIn(sentAt) === dateIn(now.toISOString());
    const day = isToday ? "Today" : `${weekday} ${date} ${month}`;
    return { id, text, sent: `${day}, ${timeOf(sentAt)}` };
  });
