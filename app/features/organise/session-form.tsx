import { useState } from "react";
import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { Chips } from "~/ui/chips";
import { TextField } from "~/ui/text-field";
import { agendaPath, formatLabels } from "./agenda";
import {
  isSessionChanged,
  ROOM_MAX,
  SESSION_DESCRIPTION_MAX,
  SESSION_TITLE_MAX,
  type SessionAnswers,
  type SessionErrors,
} from "./agenda-answers";
import fields from "./meetup-form.module.css";
import { RemoveItem } from "./remove-item";
import { SpeakersField } from "./speakers-field";

export type SessionFormResult = {
  answers?: SessionAnswers;
  errors?: SessionErrors;
  problem?: Problem;
};

type SessionFormPageProps = {
  meetup: { id: string; title: string };
  // Such as "9:00 AM – 1:00 PM".
  hours: string;
  answers: SessionAnswers;
  action: string;
  // Sent with a new session, so sending it twice doesn't add two.
  draftKey?: string;
  // Null for a new one.
  sessionId: string | null;
  result?: SessionFormResult;
};

export function SessionFormPage(props: SessionFormPageProps) {
  const { meetup, hours, answers: saved, action, draftKey, sessionId, result } = props;
  // Renders the form again, which checks whether it changed.
  const [, setSpeakerChanges] = useState(0);
  const answers = result?.answers ?? saved;
  const errors = result?.errors ?? {};
  return (
    <EditForm
      title={sessionId ? "Edit session" : "New session"}
      intro={`${meetup.title} is on from ${hours}. People see changes straight away.`}
      back={{ to: agendaPath(meetup.id), label: "Agenda" }}
      action={action}
      save={sessionId ? "Save changes" : "Add session"}
      isChanged={(form) => isSessionChanged(saved, form)}
      result={result}
      aside={
        sessionId && (
          <RemoveItem
            meetupId={meetup.id}
            item={{ id: sessionId, title: saved.title, isBreak: false }}
          />
        )
      }
    >
      {draftKey && <input type="hidden" name="draftKey" value={draftKey} />}
      <section className={styles.group}>
        <h2>About</h2>
        <TextField
          name="title"
          label="Title"
          required
          defaultValue={answers.title}
          maxLength={SESSION_TITLE_MAX}
          autoComplete="off"
          error={errors.title}
        />
        <TextField
          name="description"
          label="Description"
          multiline
          defaultValue={answers.description}
          maxLength={SESSION_DESCRIPTION_MAX}
          error={errors.description}
        />
        <Chips
          name="format"
          label="Kind of session"
          small
          pickOne
          required
          options={Object.entries(formatLabels).map(([value, label]) => ({ value, label }))}
          defaultValues={[answers.format]}
          error={errors.format}
        />
      </section>
      <section className={styles.group}>
        <h2>Time and room</h2>
        <div className={fields.times}>
          <TextField
            name="start"
            label="Starts"
            type="time"
            required
            defaultValue={answers.start}
            error={errors.start}
          />
          <TextField
            name="end"
            label="Ends"
            type="time"
            required
            defaultValue={answers.end}
            error={errors.end}
          />
        </div>
        <TextField
          name="room"
          label="Room"
          autoComplete="off"
          defaultValue={answers.room}
          maxLength={ROOM_MAX}
          error={errors.room}
        />
      </section>
      <section className={styles.group}>
        <h2>Speakers</h2>
        <SpeakersField
          // The server's answer has the ones that were typed too.
          key={result?.answers ? JSON.stringify(result.answers.speakers) : "saved"}
          defaultValue={answers.speakers}
          error={errors.speakers}
          onChange={() => setSpeakerChanges((count) => count + 1)}
        />
      </section>
    </EditForm>
  );
}
