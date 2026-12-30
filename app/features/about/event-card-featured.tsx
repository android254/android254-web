import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./event-card-featured.module.css";
import { eventPath, seatsLabel, type Meetup, type RsvpAnswer } from "~/features/meetup/meetup";
import { RsvpStatus } from "~/features/meetup/rsvp-status";

type EventCardFeaturedProps = { meetup: Meetup | null; answer: RsvpAnswer | null };

export function EventCardFeatured({ meetup, answer }: EventCardFeaturedProps) {
  return (
    <article
      className={meetup ? `${styles.card} ${styles.dated}` : styles.card}
      aria-labelledby="next-meetup"
    >
      {meetup ? <Dated meetup={meetup} answer={answer} /> : <DateToConfirm />}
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

function Dated({ meetup, answer }: { meetup: Meetup; answer: RsvpAnswer | null }) {
  const { id, title, startsAt, date, time, venue, seatsLeft, goingCount, sessionCount } = meetup;
  const invitation = seatsLeft === 0 ? "Join the waitlist" : "RSVP: it’s free";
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
      {answer && <RsvpStatus rsvp={answer} />}
      <div className={styles.action}>
        <ButtonLink to={eventPath(id)}>{answer ? "View event" : invitation}</ButtonLink>
      </div>
    </>
  );
}
