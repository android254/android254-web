import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./event-card-featured.module.css";
import { eventPath, seatsLabel, type Meetup } from "~/features/meetup/meetup";

export function EventCardFeatured({ meetup }: { meetup: Meetup | null }) {
  return (
    <article
      className={meetup ? `${styles.card} ${styles.dated}` : styles.card}
      aria-labelledby="next-meetup"
    >
      {meetup ? <Dated meetup={meetup} /> : <DateToConfirm />}
    </article>
  );
}

function DateToConfirm() {
  return (
    <div className={styles.details}>
      <p className="overline">Upcoming meetup · Date TBC</p>
      <h2 id="next-meetup" className={styles.title}>
        Android254 & Kotlin Meetup
      </h2>
      <p className={styles.place}>
        <Icon name="schedule" />
        Venue and speakers coming soon
      </p>
    </div>
  );
}

function Dated({ meetup }: { meetup: Meetup }) {
  const { id, title, startsAt, date, time, venue, seatsLeft, goingCount, sessionCount } = meetup;
  const when = meetup.isToday ? "Today" : "Upcoming meetup";
  return (
    <>
      <div className={styles.details}>
        <p className="overline">
          {when} · <time dateTime={startsAt}>{date}</time>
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
      <div className={styles.action}>
        <ButtonLink to={eventPath(id)}>
          {seatsLeft === 0 ? "Join the waitlist" : "RSVP: it’s free"}
        </ButtonLink>
      </div>
    </>
  );
}
