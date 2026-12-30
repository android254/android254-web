import { useEffect, useRef } from "react";
import { speakerFeedbackPath } from "~/features/ratings/ratings";
import { saveCountLabel } from "~/features/saving/saved-sessions";
import type { Topic } from "~/features/topics/topics";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { StatusBadge } from "~/ui/status-badge";
import { DeleteTalk, type DeleteProblem } from "./delete-talk";
import { formats, givenSessionId, levels, type Talk } from "./talk";
import { firstUnfinishedStep } from "./talk-answers";
import styles from "./talk-details.module.css";
import { monthLabel } from "./talk-months";
import { progressOf } from "./talk-progress";
import { TalkStages } from "./talk-stages";
import { stepPath, talksPath } from "./talk-steps";

const inviteStates = {
  PENDING: "Invited",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

type TalkDetailsProps = {
  talk: Talk;
  topics: readonly Topic[];
  // How many people saved its session.
  saveCount?: number;
  // The time the page was loaded.
  now: number;
  deleteProblem?: DeleteProblem;
};

export function TalkDetails({ talk, topics, saveCount = 0, now, deleteProblem }: TalkDetailsProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(talk.id);
  const format = formats.find(({ value }) => value === talk.format);
  const { state, note, stages, current } = progressOf(talk);
  const { type } = talk.status;
  const sessionId = givenSessionId(talk, now);

  // Opening another talk moves the keyboard and screen readers to it.
  useEffect(() => {
    if (shown.current !== talk.id) heading.current?.focus();
    shown.current = talk.id;
  }, [talk.id]);

  return (
    <article className={styles.talk}>
      <div className={styles.back}>
        <BackLink to={talksPath}>My talks</BackLink>
      </div>
      <header>
        <p className={`overline ${styles.format}`}>
          {format && `${format.title} · ${format.minutes} min`}
          {talk.preferredMonth && ` · ${monthLabel(talk.preferredMonth)}`}
        </p>
        <div className={styles.heading}>
          <h2 className={styles.title} ref={heading} tabIndex={-1}>
            {talk.title || "Untitled talk"}
          </h2>
          {/* An accepted talk is on the programme, so it stays as it is. */}
          {type !== "ACCEPTED" && (
            <div className={styles.actions}>
              {type === "DRAFT" && (
                <ButtonLink to={stepPath(firstUnfinishedStep(talk) ?? "materials", talk.id)}>
                  Continue your draft
                </ButtonLink>
              )}
              {type === "SUBMITTED" && (
                <ButtonLink to={stepPath("pitch", talk.id)} emphasis="tonal">
                  Edit
                </ButtonLink>
              )}
              <DeleteTalk key={talk.id} talk={talk} problem={deleteProblem} />
            </div>
          )}
          {sessionId && (
            <div className={styles.actions}>
              <ButtonLink to={speakerFeedbackPath(sessionId)} emphasis="tonal">
                See feedback
              </ButtonLink>
            </div>
          )}
        </div>
        {note && (
          <div className={styles.note}>
            <StatusBadge label={state} />
            <p>{note}</p>
          </div>
        )}
        {saveCount > 0 && <p className={styles.saves}>{saveCountLabel(saveCount)}</p>}
      </header>
      <div className={styles.columns}>
        {stages.length > 0 && (
          <section className={styles.progress} aria-label="Progress">
            <TalkStages stages={stages} current={current} rowOnSmallScreens />
            {/* The row has no room for the texts, but screen readers still get them all from it. */}
            <p className={styles.now} aria-hidden="true">
              {stages[0]?.name} {stages[0]?.text}. {stages[current]?.text}
            </p>
          </section>
        )}
        <Answers talk={talk} topics={topics} />
      </div>
    </article>
  );
}

function Answers({ talk, topics }: { talk: Talk; topics: readonly Topic[] }) {
  const takeaways = talk.outline.split("\n").filter(Boolean);
  const level = levels.find(({ value }) => value === talk.level)?.label;
  const tracks = topics.filter(({ id }) => talk.topicIds.includes(id)).map(({ name }) => name);
  const tags = level ? [...tracks, level] : tracks;
  const links = ["Slide deck", "Demo repo"]
    .map((label, index) => ({ label, url: talk.materialLinks[index] ?? "" }))
    .filter(({ url }) => /^https?:\/\//i.test(url));
  if (!talk.abstract && !takeaways.length && !tags.length && !links.length) return null;

  return (
    <div className={styles.answers}>
      {talk.abstract && (
        <section>
          <h3>{talk.status.type === "DRAFT" ? "Abstract" : "What you sent"}</h3>
          <p className={styles.abstract}>{talk.abstract}</p>
        </section>
      )}
      {takeaways.length > 0 && (
        <section>
          <h3>Takeaways</h3>
          <ul className={styles.takeaways}>
            {takeaways.map((takeaway) => (
              <li key={takeaway}>{takeaway}</li>
            ))}
          </ul>
        </section>
      )}
      {talk.panelists.length > 0 && (
        <section>
          <h3>Invited speakers</h3>
          <ul className={styles.speakers}>
            {talk.panelists.map(({ member, status }) => (
              <li key={member.id}>
                {member.displayName}
                <StatusBadge
                  label={inviteStates[status]}
                  tone={status === "ACCEPTED" ? "success" : "neutral"}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {links.length > 0 && (
        <section>
          <h3>Materials</h3>
          <ul className={styles.links}>
            {links.map(({ label, url }) => (
              <li key={label}>
                <a href={url} target="_blank" rel="noreferrer">
                  {label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tags.length > 0 && (
        <ul className={styles.tags} aria-label="Tracks and level">
          {tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
