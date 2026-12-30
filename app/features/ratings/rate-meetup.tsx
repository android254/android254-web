import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { eventPath } from "~/features/meetup/meetup";
import { Chips } from "~/ui/chips";
import { RatingFaces } from "~/ui/rating-faces";
import { TextField } from "~/ui/text-field";
import {
  commentField,
  isSameRatings,
  readRatings,
  savedRatings,
  starsField,
} from "./rating-answers";
import rows from "./rate-meetup.module.css";
import { COMMENT_MAX, hasRated, ratePath, type MyRatings, type Ratings } from "./ratings";

export type RateMeetupResult = {
  problem: Problem;
  // What was sent, for a page that loads again without scripts.
  sent?: Ratings;
};

type RateMeetupProps = {
  mine: MyRatings;
  // Such as "Fri 29 Jan".
  lastDay: string;
  result?: RateMeetupResult;
};

export function RateMeetup({ mine, lastDay, result }: RateMeetupProps) {
  const { eventId, eventTitle, sessions } = mine;
  const saved = savedRatings(mine);
  const shown = result?.sent ?? saved;
  const firstMeetup = shown.firstMeetup === null ? [] : [shown.firstMeetup ? "yes" : "no"];
  return (
    <EditForm
      title="How was it?"
      intro={`Speakers see averages and anonymous comments, never your name. You can change your answers until ${lastDay}.`}
      back={{ to: eventPath(eventId), label: eventTitle }}
      action={ratePath(eventId)}
      save={hasRated(mine) ? "Save changes" : "Send feedback"}
      isChanged={(form) => !isSameRatings(readRatings(form), saved)}
      result={result}
    >
      <section className={styles.group}>
        <h2>Rate the sessions you attended</h2>
        <div className={rows.rows}>
          {sessions.map(({ sessionId, title, speakerNames }) => {
            const given = shown.sessions.find((session) => session.sessionId === sessionId);
            return (
              <div key={sessionId} className={rows.row}>
                <RatingFaces
                  name={starsField(sessionId)}
                  overline={speakerNames.join(", ") || "Organisers"}
                  label={title}
                  defaultValue={given?.stars}
                />
                <div className={rows.comment}>
                  <TextField
                    name={commentField(sessionId)}
                    label="Anything to tell the speaker? (optional)"
                    placeholder="e.g. What you liked, or what was missing"
                    hint="Organisers read it first"
                    multiline
                    maxLength={COMMENT_MAX}
                    defaultValue={given?.comment ?? ""}
                  />
                </div>
              </div>
            );
          })}
          <div className={rows.row}>
            <RatingFaces
              name="stars"
              overline="Venue and organising"
              label="The meetup overall"
              defaultValue={shown.stars}
            />
          </div>
        </div>
      </section>
      <TextField
        name="comment"
        label="Anything we should change? (optional)"
        placeholder="e.g. More time for Q&A, a mic for the back row"
        hint="Shared with organisers only"
        multiline
        maxLength={COMMENT_MAX}
        defaultValue={shown.comment ?? ""}
      />
      <Chips
        name="firstMeetup"
        label="Was this your first Android254 meetup?"
        small
        pickOne
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
        defaultValues={firstMeetup}
      />
    </EditForm>
  );
}
