import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import { formats, type Talk } from "./talk";
import styles from "./talk-card.module.css";
import { stepPath } from "./talk-steps";

export function TalkCard({ talk }: { talk: Talk }) {
  const title = talk.title || "Untitled talk";
  const format = formats.find(({ value }) => value === talk.format);
  const { stages, current, note } = progressOf(talk);
  const { type } = talk.status;
  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <div className={styles.about}>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.details}>
            {format && `${format.title} · ${format.minutes} min · `}
            {changedOn(talk)}
          </p>
        </div>
        {type === "DRAFT" && (
          <ButtonLink to={stepPath("pitch", talk.id)} emphasis="tonal">
            Continue
            <span className="visually-hidden"> {title}</span>
          </ButtonLink>
        )}
        {type === "ACCEPTED" && <StatusBadge label="Accepted" tone="success" />}
        {type === "DECLINED" && <StatusBadge label="Not selected" />}
      </div>
      {stages.length > 0 && (
        <ol className={styles.stages}>
          {stages.map((stage, index) => (
            <li
              key={stage}
              className={index < current ? styles.done : undefined}
              aria-current={index === current ? "step" : undefined}
            >
              <span className={styles.dot} aria-hidden="true">
                {index < current && <Icon name="check" />}
              </span>
              {stage}
              {index < current && <span className="visually-hidden">, done</span>}
            </li>
          ))}
        </ol>
      )}
      <p className={styles.details}>{note}</p>
    </article>
  );
}

type Progress = { stages: string[]; current: number; note: string };

// Where a talk is, and what happens next. `current` is the stage it's in.
function progressOf({ status, panelists }: Talk): Progress {
  switch (status.type) {
    case "DRAFT":
      return { stages: [], current: 0, note: "Not sent yet. Finish it whenever you like." };
    case "SUBMITTED": {
      const waiting = panelists.filter((invite) => invite.status === "PENDING").length;
      if (waiting > 0) {
        return {
          stages: ["Sent", "Speakers accept", "Blind review", "Decision"],
          current: 1,
          note: `It goes to review once ${waiting === 1 ? "1 invited speaker has" : `${waiting} invited speakers have`} accepted.`,
        };
      }
      return {
        stages: ["Sent", "Blind review", "Decision", "On stage"],
        current: 1,
        note: "Community leads review it without seeing your name. We’ll email you and notify you in the app.",
      };
    }
    case "ACCEPTED":
      return {
        stages: ["Sent", "Blind review", "Decision", "On stage"],
        current: 3,
        note: "You’re in. Accepted speakers get a rehearsal slot and a mentor.",
      };
    case "DECLINED":
      return {
        stages: [],
        current: 0,
        note: "Not this time. The call for speakers is open all year, so you can pitch another.",
      };
  }
}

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
