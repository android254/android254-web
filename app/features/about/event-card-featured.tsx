import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./event-card-featured.module.css";
import type { Meetup } from "./meetup";

function seatsLabel(seatsLeft: number | null) {
  if (seatsLeft === null) return "Free";
  if (seatsLeft === 0) return "Full";
  return `Free · ${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`;
}

export function EventCardFeatured({ meetup }: { meetup: Meetup }) {
  const { title, startsAt, date, time, venue, seatsLeft, goingCount, sessionCount } = meetup;
  return (
    <article className={styles.card} aria-labelledby="next-meetup">
      <div className={styles.details}>
        <p className="overline">
          Upcoming meetup · <time dateTime={startsAt}>{date}</time>
        </p>
        <h2 id="next-meetup" className={styles.title}>
          {title}
        </h2>
        <p className={styles.place}>
          <Icon name="locationOn" />
          <span>
            {venue ?? "Online"} · {time}
          </span>
        </p>
      </div>
      <StatusBadge label={seatsLabel(seatsLeft)} tone="primary" />
      {(goingCount > 0 || sessionCount > 0) && (
        <div className={styles.counts}>
          {goingCount > 0 && <p className={styles.going}>{goingCount} going</p>}
          {sessionCount > 0 && (
            <p className={styles.sessions}>
              {sessionCount} {sessionCount === 1 ? "session" : "sessions"}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
