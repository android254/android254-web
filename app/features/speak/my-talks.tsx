import { Link } from "react-router";
import type { Topic } from "~/features/topics/topics";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import type { DeleteProblem } from "./delete-talk";
import styles from "./my-talks.module.css";
import { formats, sessionIdOf, type Talk } from "./talk";
import { TalkDetails } from "./talk-details";
import { progressOf } from "./talk-progress";
import { stepPath, talkPath, talksPath } from "./talk-steps";

type MyTalksProps = {
  // Null when they couldn't be loaded.
  talks: readonly Talk[] | null;
  topics: readonly Topic[];
  // How many people saved each session, by its id.
  saveCounts?: Record<string, number>;
  newTalkId: string;
  // The talk in the address. Without one, wide screens open the first talk and phones show the list.
  openId: string | null;
  // The time the page was loaded.
  now: number;
  deleteProblem?: DeleteProblem;
};

export function MyTalks(props: MyTalksProps) {
  const { talks, topics, saveCounts = {}, newTalkId, openId, now, deleteProblem } = props;
  if (!talks?.length) return <NoTalks failed={!talks} newTalkId={newTalkId} />;
  const picked = talks.find(({ id }) => id === openId);
  const open = picked ?? talks[0];
  const sessionId = open && sessionIdOf(open);
  return (
    <div className={`${styles.columns} ${picked ? styles.picked : ""}`}>
      <div className={styles.list}>
        <Back />
        <header className={styles.header}>
          <h1 className={styles.title}>My talks</h1>
          <ButtonLink to={stepPath("pitch", newTalkId)} emphasis="tonal">
            <Icon name="add" />
            New talk
          </ButtonLink>
        </header>
        <ul className={styles.talks}>
          {talks.map((talk) => {
            const { state } = progressOf(talk);
            const format = formats.find(({ value }) => value === talk.format)?.title;
            return (
              <li key={talk.id}>
                <Link
                  to={talkPath(talk.id)}
                  // The browser's Back button leaves the page, not each talk that was opened.
                  replace={Boolean(picked)}
                  className={talk === open ? styles.open : undefined}
                  aria-current={talk === picked ? "true" : undefined}
                >
                  <span className={styles.name}>{talk.title || "Untitled talk"}</span>
                  <span className={styles.state} data-state={talk.status.type}>
                    {state}
                    {format && ` · ${format}`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={styles.details}>
        {open && (
          <TalkDetails
            talk={open}
            topics={topics}
            saveCount={sessionId ? saveCounts[sessionId] : 0}
            now={now}
            deleteProblem={deleteProblem}
          />
        )}
      </div>
    </div>
  );
}

function Back() {
  return (
    <div>
      <BackLink to="/speak">Call for Speakers</BackLink>
    </div>
  );
}

function NoTalks({ failed, newTalkId }: { failed: boolean; newTalkId: string }) {
  return (
    <div className={`page ${styles.message}`}>
      <Back />
      <h1 className={styles.title}>My talks</h1>
      <h2>{failed ? "Couldn’t load your talks" : "No talks yet"}</h2>
      <p>
        {failed
          ? "Check your connection and try again."
          : "Pitch a lightning talk, a full session, a workshop or a panel. Drafts save as you go, so you can finish later."}
      </p>
      {failed ? (
        <ButtonLink to={talksPath}>Try again</ButtonLink>
      ) : (
        <ButtonLink to={stepPath("pitch", newTalkId)}>
          <Icon name="add" />
          Start a new talk
        </ButtonLink>
      )}
    </div>
  );
}
