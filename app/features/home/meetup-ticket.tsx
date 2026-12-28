import { Link } from "react-router";
import type { Meetup } from "~/features/meetup/meetup";
import { Icon } from "~/ui/icon";
import styles from "./meetup-ticket.module.css";

const TALKS_SHOWN = 3;

type MeetupTicketProps = { meetup: Meetup | null; playStoreUrl: string | null };

export function MeetupTicket({ meetup, playStoreUrl }: MeetupTicketProps) {
  const talks = meetup?.talks ?? [];
  const more = talks.length - TALKS_SHOWN;
  return (
    <article className={styles.ticket} aria-labelledby="next-meetup">
      <div className={styles.top}>
        <p className={styles.day}>
          {meetup ? (
            <time dateTime={meetup.startsAt}>
              <span>{meetup.day.month}</span> <b>{meetup.day.date}</b>{" "}
              <span>{meetup.day.weekday}</span>
            </time>
          ) : (
            <Icon name="event" />
          )}
        </p>
        <div className={styles.details}>
          <p className="overline">Next meetup</p>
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
      </ul>
      {meetup && (
        <p className={styles.foot}>
          <span>{seatsLabel(meetup.seatsLeft)}</span>
          {playStoreUrl && meetup.seatsLeft !== 0 && (
            <a href={playStoreUrl}>Save your place in the app</a>
          )}
        </p>
      )}
    </article>
  );
}

function seatsLabel(seatsLeft: number | null): string {
  if (seatsLeft === null) return "Free";
  if (seatsLeft === 0) return "Full";
  return `Free · ${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`;
}
