import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useHasScripts } from "~/core/has-scripts";
import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { Switches } from "~/ui/switches";
import { TextField } from "~/ui/text-field";
import { agendaPath, type TimesPreview } from "./agenda";
import { endAfterMove, endLater, type TimesErrors } from "./agenda-answers";
import fields from "./meetup-form.module.css";
import own from "./times-page.module.css";

const PREVIEW_AFTER_MILLIS = 300;
const STEP_MINUTES = 5;

export type TimesProblem = "overlap" | "notAccepted" | "failed";
export type PreviewResult = { preview: TimesPreview } | { previewProblem: TimesProblem };
export type TimesResult = {
  errors?: TimesErrors;
  problem?: Problem;
  // What was sent, for a page that loads again without scripts.
  answers?: { start: string; end: string; moveLater: boolean };
};

const problems: Record<TimesProblem, string> = {
  overlap: "That’s when something else is on. Pick another time, or move everything after it.",
  notAccepted:
    "That time doesn’t work. It can’t start or end before now, or start before the doors open.",
  failed: "Couldn’t work out the new times. Check your connection.",
};

// Previews go to the fetcher, so the page itself only gets the other answers.
export const timesResultOf = (
  answer: PreviewResult | TimesResult | undefined,
): TimesResult | undefined =>
  answer && !("preview" in answer) && !("previewProblem" in answer) ? answer : undefined;

type TimesPageProps = {
  meetup: { id: string; title: string };
  item: {
    title: string;
    start: string;
    end: string;
    startsAt: string;
    endsAt: string;
    // False once an organiser started it.
    canMoveStart: boolean;
  };
  // Starts it now, rather than changing its times.
  isStarting: boolean;
  action: string;
  // What moving everything along would do, when it's starting.
  preview: PreviewResult | null;
  result?: TimesResult;
};

export function TimesPage(props: TimesPageProps) {
  const { meetup, item, isStarting, action, preview: first, result } = props;
  const hasScripts = useHasScripts();
  const given = result?.answers ?? { start: item.start, end: item.end, moveLater: true };
  const [times, setTimes] = useState({ start: given.start, end: given.end });
  const [moveLater, setMoveLater] = useState(given.moveLater);
  // A new key shows a time that wasn't typed.
  const [ends, setEnds] = useState(0);
  const fetcher = useFetcher<PreviewResult>();
  const wrapper = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const isChanged = isStarting || times.start !== item.start || times.end !== item.end;
  const ask = () => {
    clearTimeout(timer.current);
    setIsWaiting(true);
    timer.current = setTimeout(() => {
      setIsWaiting(false);
      const form = wrapper.current?.closest("form");
      if (!form) return;
      const body = new FormData(form);
      body.set("intent", "preview");
      void fetcher.submit(body, { method: "post", action });
    }, PREVIEW_AFTER_MILLIS);
  };
  const changeEnd = (end: string) => {
    setTimes((now) => ({ ...now, end }));
    setEnds((count) => count + 1);
    ask();
  };

  const isAsking = isWaiting || fetcher.state !== "idle";
  const latest = fetcher.data ?? (moveLater ? first : null);
  const errors = result?.errors ?? {};
  return (
    <EditForm
      title={isStarting ? "Start now?" : "Change times"}
      intro={item.title}
      back={{ to: agendaPath(meetup.id), label: "Agenda" }}
      action={action}
      save={isStarting ? "Start now" : "Save the new times"}
      isChanged={() => isChanged}
      hasDefaults={isStarting}
      result={result}
    >
      <input type="hidden" name="previousStartsAt" value={item.startsAt} />
      <input type="hidden" name="previousEndsAt" value={item.endsAt} />
      <div className={own.fields} ref={wrapper}>
        {!isStarting && (
          <section className={styles.group}>
            <div
              className={fields.times}
              onChange={(event) => {
                const { target } = event;
                if (!(target instanceof HTMLInputElement) || !target.value) return;
                const { name, value } = target;
                if (name === "end") {
                  setTimes((now) => ({ ...now, end: value }));
                  ask();
                } else if (name === "start") {
                  // Moving the start keeps its length.
                  const end = endAfterMove(times.start, value, times.end);
                  setTimes({ start: value, end });
                  setEnds((count) => count + 1);
                  ask();
                }
              }}
            >
              {item.canMoveStart ? (
                <TextField
                  name="start"
                  label="Starts"
                  type="time"
                  required
                  defaultValue={given.start}
                  error={errors.start}
                />
              ) : (
                <input type="hidden" name="start" value={item.start} />
              )}
              <TextField
                key={ends}
                name="end"
                label="Ends"
                type="time"
                required
                defaultValue={times.end}
                error={errors.end}
              />
            </div>
            {!item.canMoveStart && (
              <p className={own.quiet}>It has started, so only the end can change.</p>
            )}
            {hasScripts && (
              <div className={own.steps}>
                <Button
                  emphasis="tonal"
                  onClick={() => changeEnd(endLater(times.end, -STEP_MINUTES))}
                >
                  {STEP_MINUTES} min shorter
                </Button>
                <Button
                  emphasis="tonal"
                  onClick={() => changeEnd(endLater(times.end, STEP_MINUTES))}
                >
                  {STEP_MINUTES} min longer
                </Button>
              </div>
            )}
          </section>
        )}
        <Switches
          label="What moves"
          options={[
            {
              name: "moveLater",
              title: "Move everything after it",
              description: "By the same amount, so nothing overlaps.",
              checked: moveLater,
            },
          ]}
          onChange={(_, checked) => {
            setMoveLater(checked);
            ask();
          }}
        />
        <section aria-live="polite" aria-busy={isAsking}>
          {isChanged && (isAsking || latest) && (
            <Preview result={isAsking ? null : latest} isWaiting={isAsking} />
          )}
        </section>
      </div>
    </EditForm>
  );
}

type PreviewProps = { result: PreviewResult | null; isWaiting: boolean };

function Preview({ result, isWaiting }: PreviewProps) {
  if (isWaiting || !result) return <p className={own.quiet}>Working out the new times…</p>;
  if ("previewProblem" in result) {
    return (
      <InlineNote tone="error" title="These times don’t work">
        {problems[result.previewProblem]}
      </InlineNote>
    );
  }
  const { changes, meetupEnds } = result.preview;
  return (
    <>
      <h2 className={own.heading}>New times</h2>
      {changes.length > 0 ? (
        <ul className={own.changes}>
          {changes.map(({ id, title, before, after }) => (
            <li key={id}>
              <span className={own.name}>{title}</span>
              <span>
                <s className={own.quiet}>
                  <span className="visually-hidden">Was </span>
                  {before}
                </s>{" "}
                <span className="visually-hidden">Now </span>
                <strong>{after}</strong>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={own.quiet}>The planned times stay as they are.</p>
      )}
      {meetupEnds && <p className={own.ends}>The meetup will end at {meetupEnds}.</p>}
    </>
  );
}
