import type { Viewer } from "~/core/viewer";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./my-talks.module.css";
import { SpeakerSpace } from "./speaker-space";
import type { Talk } from "./talk";
import { TalkCard } from "./talk-card";
import { stepPath, talksPath } from "./talk-steps";

// Without `talks`, they couldn't be loaded.
type MyTalksProps = { viewer: Viewer | null; talks: readonly Talk[] | null; newTalkId: string };

const sections = [
  { title: "Drafts", includes: ["DRAFT"] },
  { title: "Submitted", includes: ["SUBMITTED"] },
  { title: "Decided", includes: ["ACCEPTED", "DECLINED"] },
];

export function MyTalks({ viewer, talks, newTalkId }: MyTalksProps) {
  return (
    <SpeakerSpace viewer={viewer} back={{ to: "/speak", label: "Call for Speakers" }}>
      <header className={styles.header}>
        <h1 className={styles.title}>My talks</h1>
        {talks && (
          <ButtonLink to={stepPath("pitch", newTalkId)}>
            <Icon name="add" />
            Start a new talk
          </ButtonLink>
        )}
      </header>
      {!talks && (
        <div className={styles.message}>
          <h2>Couldn’t load your talks</h2>
          <p>Check your connection and try again.</p>
          <ButtonLink to={talksPath}>Try again</ButtonLink>
        </div>
      )}
      {talks?.length === 0 && (
        <div className={styles.message}>
          <h2>No talks yet</h2>
          <p>
            Pitch a lightning talk, a full session, a workshop or a panel. Drafts save as you go, so
            you can finish later.
          </p>
        </div>
      )}
      {sections.map(({ title, includes }) => {
        const shown = (talks ?? []).filter(({ status }) => includes.includes(status.type));
        if (shown.length === 0) return null;
        return (
          <section key={title} aria-label={title}>
            <h2 className="overline">{title}</h2>
            <ul className={styles.talks}>
              {shown.map((talk) => (
                <li key={talk.id}>
                  <TalkCard talk={talk} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </SpeakerSpace>
  );
}
