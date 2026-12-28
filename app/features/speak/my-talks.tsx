import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./my-talks.module.css";
import { formats, type Talk } from "./talk";
import { stepPath, talksPath } from "./talk-steps";

// Without `talks`, they couldn't be loaded.
type MyTalksProps = { talks: readonly Talk[] | null; newTalkId: string };

const sections = [
  { title: "Drafts", includes: ["DRAFT"] },
  { title: "Submitted", includes: ["SUBMITTED"] },
  { title: "Decided", includes: ["ACCEPTED", "DECLINED"] },
];

export function MyTalks({ talks, newTalkId }: MyTalksProps) {
  return (
    <div className={`page ${styles.page}`}>
      <header>
        <BackLink to="/speak">Call for Speakers</BackLink>
        <div className={styles.title}>
          <h1 className="headline">My talks</h1>
          {talks && (
            <ButtonLink to={stepPath("pitch", newTalkId)}>
              <Icon name="add" />
              Start a new talk
            </ButtonLink>
          )}
        </div>
      </header>
      {!talks && (
        <div className={styles.unavailable}>
          <h2 className={styles.name}>Couldn’t load your talks</h2>
          <p className={styles.details}>Check your connection and try again.</p>
          <ButtonLink to={talksPath}>Try again</ButtonLink>
        </div>
      )}
      {talks?.length === 0 && (
        <div>
          <h2 className={styles.name}>No talks yet</h2>
          <p className={styles.details}>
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
                <TalkRow key={talk.id} talk={talk} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function TalkRow({ talk }: { talk: Talk }) {
  const format = formats.find(({ value }) => value === talk.format);
  const isDraft = talk.status.type === "DRAFT";
  return (
    <li className={styles.talk}>
      <div className={styles.about}>
        <p className={styles.name}>{talk.title || "Untitled talk"}</p>
        <p className={styles.details}>
          {format && `${format.title} · ${format.minutes} min · `}
          {changedOn(talk)}
        </p>
      </div>
      {isDraft ? (
        <ButtonLink to={stepPath("pitch", talk.id)} emphasis="tonal">
          Continue
          <span className="visually-hidden"> {talk.title || "Untitled talk"}</span>
        </ButtonLink>
      ) : (
        <StatusBadge
          label={labels[talk.status.type]}
          tone={talk.status.type === "ACCEPTED" ? "success" : "neutral"}
        />
      )}
    </li>
  );
}

const labels = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  ACCEPTED: "Accepted",
  DECLINED: "Not selected",
};

// Named, so the server and the browser write the same date.
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});

function changedOn({ status }: Talk): string {
  switch (status.type) {
    case "DRAFT":
      return `Saved ${date.format(new Date(status.lastSavedAt))}`;
    case "SUBMITTED":
      return `Sent ${date.format(new Date(status.at))}`;
    default:
      return `Sent ${date.format(new Date(status.submittedAt))}`;
  }
}
