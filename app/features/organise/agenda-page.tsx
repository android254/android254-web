import { Form, useNavigation } from "react-router";
import { useFresh } from "~/core/use-fresh";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { IconButton } from "~/ui/icon-button";
import { InlineNote } from "~/ui/inline-note";
import { TwoColumns } from "~/ui/two-columns";
import {
  agendaItemPath,
  agendaPath,
  latestAgendaPath,
  newBreakPath,
  newSessionPath,
  startPath,
  timesPath,
  type Agenda,
  type AgendaItem,
  type AgendaProblem,
  type AgendaResult,
} from "./agenda";
import { AgendaRow } from "./agenda-row";
import styles from "./agenda-page.module.css";
import { managePath } from "./organise";

// What was just done, from the page's address.
export const agendaDones = ["saved", "removed", "started", "times", "changed"] as const;
export type AgendaDone = (typeof agendaDones)[number];

const notices: Record<AgendaDone, { title: string; text: string }> = {
  saved: { title: "Agenda saved", text: "The times are up to date, on the site and in the app." },
  removed: { title: "Removed from the agenda", text: "The times are up to date." },
  started: { title: "It’s live now", text: "Members see it on the site and in the app." },
  times: { title: "New times saved", text: "Members see them on the site and in the app." },
  changed: {
    title: "The agenda had changed",
    text: "Someone else changed it, or this has started already. Here’s the latest.",
  },
};

const problems: Record<AgendaProblem, string> = {
  failed: "Check your connection and try again.",
  signedOut: "You’re signed out. Sign in and try again.",
  changed: "Someone else changed the agenda, or this has started already. Here’s the latest.",
};

type AgendaPageProps = { agenda: Agenda; done?: AgendaDone; result?: AgendaResult };

export function AgendaPage({ agenda: loaded, done, result }: AgendaPageProps) {
  const { id } = loaded.meetup;
  const agenda = useFresh(loaded.isRunning ? latestAgendaPath(id) : null, loaded);
  const { meetup, items, isOpen, canRun, isRunning } = agenda;
  const canChange = isOpen && canRun;
  const isBusy = useNavigation().state !== "idle";
  const problem = !isBusy && result && "problem" in result ? problems[result.problem] : null;
  const notice = done && !result ? notices[done] : null;
  return (
    <TwoColumns
      notice={
        (problem && (
          <InlineNote tone="error" title="That didn’t work">
            {problem}
          </InlineNote>
        )) ||
        (notice && <InlineNote title={notice.title}>{notice.text}</InlineNote>)
      }
      side={
        <>
          <BackLink to={managePath(id)}>{meetup.title}</BackLink>
          <h1 className={styles.title}>Agenda</h1>
          {canChange && isRunning && <RunningTheDay agenda={agenda} />}
          {canChange && (
            <div className={styles.buttons}>
              <ButtonLink to={newSessionPath(id)} emphasis={isRunning ? "tonal" : "filled"}>
                <Icon name="add" />
                Add a session
              </ButtonLink>
              {items.length > 0 && (
                <ButtonLink to={newBreakPath(id)} emphasis="tonal">
                  Add a break
                </ButtonLink>
              )}
            </div>
          )}
          {!isOpen && (
            <p className={styles.quiet}>
              This meetup has ended or was cancelled, so its agenda can’t be changed.
            </p>
          )}
          {isOpen && !canRun && (
            <InlineNote title="You can’t change this agenda">
              Only this meetup’s own organisers can. Edit the meetup and save it to add yourself.
            </InlineNote>
          )}
        </>
      }
    >
      {items.length > 0 ? (
        <ol className={styles.items} aria-label="Agenda">
          {items.map((item) => (
            <AgendaRow key={item.id} item={item}>
              {canChange && <ItemActions meetupId={id} item={item} isBusy={isBusy} />}
            </AgendaRow>
          ))}
        </ol>
      ) : (
        <div>
          <h2 className={styles.empty}>Nothing on the agenda yet</h2>
          <p className={styles.quiet}>
            {canChange && "Add the first session. "}People see it on the meetup’s page.
          </p>
        </div>
      )}
    </TwoColumns>
  );
}

function RunningTheDay({ agenda }: { agenda: Agenda }) {
  const { meetup, items, isPicked } = agenda;
  const live = items.find((item) => item.live);
  const next = items.find((item) => item.isNext);
  const isWaiting = live?.live === "planned";
  const toStart = isWaiting ? live : next;
  const isGoingBack = useNavigation().formData?.get("intent") === "plan";
  return (
    <section className={styles.running} aria-labelledby="running">
      <h2 id="running">Running the day</h2>
      {live && (
        <p>
          <span className="overline">{isWaiting ? "Planned for now" : "On now"}</span>
          <strong className={styles.name}>{live.title}</strong>
          <span className={styles.quiet}>{live.time}</span>
        </p>
      )}
      {next && (
        <p className={styles.quiet}>
          Next: {next.title}, {next.time}
        </p>
      )}
      <div className={styles.buttons}>
        {toStart && (
          <ButtonLink to={startPath(meetup.id, toStart.id)}>
            {isWaiting ? "Start now" : isPicked ? "Start the next one" : "Start the first one"}
          </ButtonLink>
        )}
        {live && (
          <ButtonLink to={timesPath(meetup.id, live.id)} emphasis="tonal">
            Change times
          </ButtonLink>
        )}
      </div>
      <p className={styles.note}>
        {isPicked
          ? "Start each session or break when it really starts. Members see it as live until you start the next one."
          : "Nobody has started anything yet, so members see the planned times."}
      </p>
      {isPicked && (
        <Form
          method="post"
          action={agendaPath(meetup.id)}
          className={styles.back}
          preventScrollReset
        >
          <Button type="submit" name="intent" value="plan" emphasis="text" busy={isGoingBack}>
            Go back to the planned times
          </Button>
        </Form>
      )}
    </section>
  );
}

type ItemActionsProps = { meetupId: string; item: AgendaItem; isBusy: boolean };

function ItemActions({ meetupId, item, isBusy }: ItemActionsProps) {
  const { id, title, above, below, canEdit, canStart, canChangeTimes } = item;
  const name = <span className="visually-hidden">{title}</span>;
  return (
    <div className={styles.actions}>
      <div className={styles.links}>
        {canStart && (
          <ButtonLink to={startPath(meetupId, id)} emphasis="text">
            Start now {name}
          </ButtonLink>
        )}
        {canEdit && (
          <ButtonLink to={agendaItemPath(meetupId, id)} emphasis="text">
            Edit {name}
          </ButtonLink>
        )}
        {canChangeTimes && (
          <ButtonLink to={timesPath(meetupId, id)} emphasis="text">
            Change times {name}
          </ButtonLink>
        )}
      </div>
      {(above || below) && (
        <>
          <Move {...{ meetupId, id, title, isBusy }} intent="up" other={above} />
          <Move {...{ meetupId, id, title, isBusy }} intent="down" other={below} />
        </>
      )}
    </div>
  );
}

type MoveProps = {
  meetupId: string;
  id: string;
  title: string;
  intent: "up" | "down";
  // What it swaps places with. Null when it can't.
  other: string | null;
  isBusy: boolean;
};

function Move({ meetupId, id, title, intent, other, isBusy }: MoveProps) {
  const isOff = isBusy || !other;
  return (
    <Form
      method="post"
      action={agendaPath(meetupId)}
      preventScrollReset
      onSubmit={(event) => {
        if (isOff) event.preventDefault();
      }}
    >
      <input type="hidden" name="sessionId" value={id} />
      <input type="hidden" name="other" value={other ?? ""} />
      {/* Stays focusable, so the keyboard isn’t lost when it reaches the top or the bottom. */}
      <IconButton type="submit" name="intent" value={intent} aria-disabled={isOff || undefined}>
        <Icon name={intent === "up" ? "expandLess" : "expandMore"} />
        <span className="visually-hidden">
          Move {title} {intent}
        </span>
      </IconButton>
    </Form>
  );
}
