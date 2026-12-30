import { Link } from "react-router";
import { DateTile } from "~/features/meetup/date-tile";
import {
  eventPath,
  goingLabel,
  seatsLabel,
  type Meetup,
  type Rsvp,
} from "~/features/meetup/meetup";
import { RsvpButton } from "~/features/meetup/rsvp-button";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./meetup-ticket.module.css";

const TALKS_SHOWN = 3;

type MeetupTicketProps = { meetup: Meetup | null; rsvp: Rsvp | null; signedIn: boolean };

export function MeetupTicket({ meetup, rsvp, signedIn }: MeetupTicketProps) {
  const talks = meetup?.talks ?? [];
  const more = talks.length - TALKS_SHOWN;
  return (
    <article className={styles.ticket} aria-labelledby="next-meetup">
      <div className={styles.top}>
        <DateTile meetup={meetup} />
        <div className={styles.details}>
          <p className="overline">{meetup?.isToday ? "Today" : "Next meetup"}</p>
          <h2 id="next-meetup" className={styles.title}>
            {meetup?.title ?? "Date to be confirmed"}
          </h2>
          <p className={styles.place}>
            {meetup ? (meetup.venue ?? "Online") : "Venue and talks coming soon"}
          </p>
          {meetup && <p className={styles.place}>{meetup.time}</p>}
        </div>
      </div>
      <ul className={styles.talks} aria-label="Talks">
        {talks.slice(0, TALKS_SHOWN).map(({ id, title, time, speakers }) => (
          <li key={id}>
            <span className={styles.time}>{time}</span>
            <div className={styles.talk}>
              <p className={styles.name}>{title}</p>
              {speakers.length > 0 && <p className={styles.note}>{speakers.join(", ")}</p>}
            </div>
          </li>
        ))}
        {more > 0 && (
          <li className={styles.more}>
            And {more} more {more === 1 ? "talk" : "talks"}
          </li>
        )}
        {meetup && talks.length === 0 && (
          <li className={styles.more}>The programme isn’t out yet.</li>
        )}
        {!meetup && (
          <li className={styles.yours}>
            <span className={styles.time}>
              <Icon name="mic" />
            </span>
            <div className={styles.talk}>
              <Link className={styles.name} to="/speak">
                Your talk
              </Link>
              <p className={styles.note}>First talk or fiftieth. The call is open all year.</p>
            </div>
          </li>
        )}
      </ul>
      {meetup && (
        <div className={styles.foot}>
          <p>
            <span className={styles.going}>{goingLabel(meetup.goingCount)}</span>
            <br />
            {seatsLabel(meetup.seatsLeft)}
          </p>
          <div className={styles.actions}>
            <RsvpButton meetup={meetup} rsvp={rsvp} signedIn={signedIn} />
            <ButtonLink to={eventPath(meetup.id)} emphasis="tonal">
              View event and sessions
            </ButtonLink>
          </div>
        </div>
      )}
    </article>
  );
}
