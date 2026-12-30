import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { Chips } from "~/ui/chips";
import { OptionCards } from "~/ui/option-cards";
import { TextField } from "~/ui/text-field";
import { agendaPath } from "./agenda";
import {
  BEFORE_EVERYTHING,
  breakLengths,
  readBreak,
  SESSION_TITLE_MAX,
  type BreakAnswers,
  type BreakErrors,
} from "./agenda-answers";
import { RemoveItem } from "./remove-item";

export type BreakPlace = { id: string; title: string; time: string };

export type BreakFormResult = { answers?: BreakAnswers; errors?: BreakErrors; problem?: Problem };

type BreakFormPageProps = {
  meetup: { id: string; title: string };
  answers: BreakAnswers;
  action: string;
  draftKey?: string;
  // Null for a new one.
  breakId: string | null;
  // What a new break can follow. A saved one is moved on the agenda.
  places: readonly BreakPlace[];
  canComeFirst: boolean;
  result?: BreakFormResult;
};

export function BreakFormPage(props: BreakFormPageProps) {
  const { meetup, answers: saved, action, draftKey, breakId, places, canComeFirst, result } = props;
  const answers = result?.answers ?? saved;
  const errors = result?.errors ?? {};
  const isChanged = (form: FormData) =>
    JSON.stringify({ ...saved, after: "" }) !== JSON.stringify({ ...readBreak(form), after: "" });
  return (
    <EditForm
      title={breakId ? "Edit break" : "Add a break"}
      intro="Everything after it moves to fit. If it no longer fits, the meetup ends later."
      back={{ to: agendaPath(meetup.id), label: "Agenda" }}
      action={action}
      save={breakId ? "Save changes" : "Add break"}
      // A new one can be added as it is.
      isChanged={(form) => !breakId || isChanged(form)}
      hasDefaults={!breakId}
      result={result}
      aside={
        breakId && (
          <RemoveItem
            meetupId={meetup.id}
            item={{ id: breakId, title: saved.title, isBreak: true }}
          />
        )
      }
    >
      {draftKey && <input type="hidden" name="draftKey" value={draftKey} />}
      <section className={styles.group}>
        <TextField
          name="title"
          label="Name"
          required
          defaultValue={answers.title}
          maxLength={SESSION_TITLE_MAX}
          autoComplete="off"
          error={errors.title}
        />
        <Chips
          name="minutes"
          label="How long"
          small
          pickOne
          required
          options={breakLengths(saved.minutes).map((minutes) => ({
            value: String(minutes),
            label: `${minutes} min`,
          }))}
          defaultValues={[answers.minutes]}
          error={errors.minutes}
        />
        {!breakId && (
          <OptionCards
            name="after"
            label="Goes after"
            small
            options={[
              ...(canComeFirst
                ? [{ value: BEFORE_EVERYTHING, title: "The start, before everything" }]
                : []),
              ...places.map(({ id, title, time }) => ({ value: id, title, description: time })),
            ]}
            defaultValue={answers.after}
          />
        )}
      </section>
    </EditForm>
  );
}
