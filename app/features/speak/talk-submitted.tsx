import { ButtonLink } from "~/ui/button";
import type { Talk } from "./talk";
import { progressOf } from "./talk-progress";
import { TalkStages } from "./talk-stages";
import { talkPath } from "./talk-steps";
import styles from "./talk-submitted.module.css";

export function TalkSubmitted({ firstName, talk }: { firstName: string; talk: Talk }) {
  const { stages, current } = progressOf(talk);
  return (
    <div className={`page ${styles.page}`}>
      <header>
        <h1 className={styles.title}>Talk submitted</h1>
        <p className={styles.thanks}>
          Thanks{firstName && `, ${firstName}`}. Here’s what happens next.
        </p>
      </header>
      <section className={styles.card} aria-labelledby="sent-talk">
        <h2 className={styles.name} id="sent-talk">
          {talk.title}
        </h2>
        <TalkStages stages={stages} current={current} across />
      </section>
      <div>
        <ButtonLink to={talkPath(talk.id)}>View my talks</ButtonLink>
      </div>
    </div>
  );
}
