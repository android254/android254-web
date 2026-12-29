import { data, redirect } from "react-router";
import type { ApiResult } from "~/core/api.server";
import { problemOf } from "~/features/editing/problems";
import type { MeetupFormResult } from "./meetup-form";
import {
  errorsFor,
  readMeetup,
  readPoster,
  removesPoster,
  toEventForm,
  type EventForm,
} from "./meetup-answers";
import { managePath, type ManagedEvent } from "./organise";
import type { openOrganiser } from "./organise.server";

type Organiser = Pick<
  ReturnType<typeof openOrganiser>,
  "headers" | "savePoster" | "removePoster" | "signIn"
>;

// Creating and editing only differ in how the answers are sent.
export async function saveMeetup(
  form: FormData,
  organiser: Organiser,
  send: (answers: EventForm) => Promise<ApiResult<ManagedEvent>>,
) {
  const { headers } = organiser;
  const answers = readMeetup(form);
  const stay = (result: MeetupFormResult, status: number) =>
    data<MeetupFormResult>({ answers, ...result }, { status, headers });

  const checked = toEventForm(answers);
  if (!checked.ok) return stay({ errors: checked.errors }, 422);
  const saved = await send(checked.form);
  if (!saved.ok) {
    const errors = saved.reason === "invalid" ? errorsFor(saved.field) : undefined;
    if (errors) return stay({ errors }, 422);
    return stay({ problem: problemOf(saved.reason) }, 503);
  }

  const { id, coverImageUrl } = saved.value;
  const poster = readPoster(form);
  const removes = removesPoster(form) && coverImageUrl !== null;
  const changed = poster
    ? await organiser.savePoster(id, poster)
    : removes
      ? await organiser.removePoster(id)
      : null;
  // The rest is saved, so the form would only save it twice.
  const done = changed && !changed.ok ? "posterFailed" : "saved";
  return redirect(`${managePath(id)}?done=${done}`, { headers });
}
