import { Link } from "react-router";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./my-talks.module.css";
import type { Talk, Topic } from "./talk";
import { TalkDetails } from "./talk-details";
import { progressOf } from "./talk-progress";
import { StageBar } from "./talk-stages";
import { stepPath, talkPath, talksPath } from "./talk-steps";

type MyTalksProps = {
  // Null when they couldn't be loaded.
  talks: readonly Talk[] | null;
  topics: readonly Topic[];
  newTalkId: string;
  // The talk in the address. Without one, wide screens open the first talk and phones show the list.
  openId: string | null;
};

export function MyTalks({ talks, topics, newTalkId, openId }: MyTalksProps) {
  if (!talks?.length) return <NoTalks failed={!talks} newTalkId={newTalkId} />;
  const picked = talks.find(({ id }) => id === openId);
  const open = picked ?? talks[0];
  return (
    <div className={`${styles.columns} ${picked ? styles.picked : ""}`}>
      <div className={styles.list}>
        <h1 className={styles.title}>My talks</h1>
        <ul className={styles.talks}>
          {talks.map((talk) => {
            const { state, stages, current } = progressOf(talk);
            return (
              <li key={talk.id}>
                <Link
                  to={talkPath(talk.id)}
                  className={talk === open ? styles.open : undefined}
                  aria-current={talk === picked ? "true" : undefined}
                >
                  <span className={styles.name}>{talk.title || "Untitled talk"}</span>
                  <span className={styles.state}>{state}</span>
                  {stages.length > 0 && <StageBar stages={stages} current={current} />}
                </Link>
              </li>
            );
          })}
        </ul>
        <ButtonLink to={stepPath("pitch", newTalkId)}>
          <Icon name="add" />
          Start a new talk
        </ButtonLink>
      </div>
      <div className={styles.details}>{open && <TalkDetails talk={open} topics={topics} />}</div>
    </div>
  );
}

function NoTalks({ failed, newTalkId }: { failed: boolean; newTalkId: string }) {
  return (
    <div className={`page ${styles.message}`}>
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
