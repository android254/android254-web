import { redirect } from "react-router";
import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import { photoUrlOf } from "~/core/viewer";
import { timeOf } from "~/features/meetup/meetup-dates.server";
import type { ManagedEvent } from "~/features/organise/organise";
import { entryOf } from "~/features/ticket/ticket";
import type { Arrival, Desk, Outcome } from "./check-in";

type ApiCheckedIn = {
  type: "CHECKED_IN";
  attendeeName: string;
  attendeeAvatarUrl: string | null;
  entryType: string;
  at: string;
};
type ApiCheckIn =
  | ApiCheckedIn
  | {
      type: "ALREADY_CHECKED_IN";
      attendeeName: string;
      attendeeAvatarUrl: string | null;
      firstCheckedInAt: string;
    }
  | { type: "NOT_ON_LIST" };

export type TicketCode = { type: "QR_PAYLOAD" | "SHORT_CODE"; value: string };

const RECENT_COUNT = 5;

// The backend only lets organisers in.
// Return `headers` with the response, or refreshed sessions are lost.
export function openCheckIn(request: Request, config: SiteConfig, eventId: string) {
  const { headers, call } = openApi(request, config);
  const id = encodeURIComponent(eventId);
  const post = <T>(path: string, idempotencyKey: string, body?: TicketCode) =>
    call<T>(`events/${id}/${path}`, { method: "POST", body, idempotencyKey });
  return {
    headers,
    event: () => call<ManagedEvent>(`organiser/events/${id}`),

    async desk(): Promise<ApiResult<Desk>> {
      const [summary, recent] = await Promise.all([
        call<{ checkedIn: number }>(`events/${id}/check-in-summary`),
        call<{ items: ApiCheckedIn[] }>(`events/${id}/check-ins/recent?limit=${RECENT_COUNT}`),
      ]);
      if (!summary.ok) return summary;
      if (!recent.ok) return recent;
      return {
        ok: true,
        value: {
          checkedIn: summary.value.checkedIn,
          recent: recent.value.items.map(toArrival),
          undoKey: crypto.randomUUID(),
        },
      };
    },

    async checkIn(code: TicketCode, key: string): Promise<ApiResult<Outcome>> {
      const answer = await post<ApiCheckIn>("check-ins", key, code);
      return answer.ok ? { ok: true, value: toOutcome(answer.value) } : answer;
    },

    async undo(key: string): Promise<ApiResult<Outcome>> {
      const undone = await post<ApiCheckedIn>("check-ins/undo", key);
      if (!undone.ok) return undone;
      return { ok: true, value: { type: "undone", name: undone.value.attendeeName } };
    },

    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}

const toArrival = (checkIn: ApiCheckedIn): Arrival => ({
  name: checkIn.attendeeName,
  photoUrl: photoUrlOf(checkIn.attendeeAvatarUrl),
  time: timeOf(checkIn.at),
  entry: entryOf(checkIn.entryType),
});

function toOutcome(checkIn: ApiCheckIn): Outcome {
  switch (checkIn.type) {
    case "CHECKED_IN":
      return { type: "checkedIn", ...toArrival(checkIn) };
    case "ALREADY_CHECKED_IN":
      return {
        type: "alreadyIn",
        name: checkIn.attendeeName,
        photoUrl: photoUrlOf(checkIn.attendeeAvatarUrl),
        time: timeOf(checkIn.firstCheckedInAt),
      };
    case "NOT_ON_LIST":
      return { type: "notOnList" };
  }
}
