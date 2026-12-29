import { initialsOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import styles from "./event-page.module.css";
import {
  eventsPath,
  goingLabel,
  seatsLabel,
  sessionsLabel,
  type MeetupDetails,
  type Rsvp,
  type Session,
} from "./meetup";
import { RsvpButton, type RsvpResult } from "./rsvp-button";

type EventPageProps = {
  event: MeetupDetails;
  rsvp: Rsvp | null;
  signedIn: boolean;
  // Where its organisers change it. Null for everyone else.
  managePath: string | null;
  result?: RsvpResult;
};

export function EventPage({ event, rsvp, signedIn, managePath, result }: EventPageProps) {
  const { description, posterUrl, topics, organisers, sessions, sponsors } = event;
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={eventsPath}>Events</BackLink>
          <header>
            <p className="overline">{event.chapter}</p>
            <h1 className={styles.title}>{event.title}</h1>
          </header>
          <WhenAndWhere event={event} />
          {!event.isCancelled && !event.isOver && (
            <p>
              <span className={styles.going}>{goingLabel(event.goingCount)}</span>
              <br />
              <span className={styles.quiet}>{seatsLabel(event.seatsLeft)}</span>
            </p>
          )}
          <RsvpButton meetup={event} rsvp={rsvp} signedIn={signedIn} canCancel result={result} />
          {event.isOver && !event.isCancelled && <StatusBadge label="This event is over" />}
          {managePath && (
            <ButtonLink to={managePath} emphasis="tonal">
              Manage meetup
            </ButtonLink>
          )}
        </>
      }
    >
      <Sections>
        {posterUrl && (
          <img className={styles.poster} src={posterUrl} alt="" width={1200} height={675} />
        )}
        <Section title="About">
          <p className={styles.description}>{description}</p>
          {topics.length > 0 && (
            <ul className={styles.topics} aria-label="Topics">
              {topics.map(({ id, name }) => (
                <li key={id}>
                  <StatusBadge label={name} />
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section
          title="Sessions"
          note={sessions.length > 0 ? sessionsLabel(sessions.length) : undefined}
        >
          {sessions.length > 0 ? (
            <ol className={styles.sessions}>
              {sessions.map((session) => (
                <SessionRow key={session.id} session={session} />
              ))}
            </ol>
          ) : (
            <p className={styles.quiet}>The programme isn’t out yet.</p>
          )}
        </Section>
        {organisers.length > 0 && (
          <Section title="Organisers">
            <ul className={styles.people}>
              {organisers.map(({ id, name, photoUrl }) => (
                <li key={id}>
                  <Avatar initials={initialsOf(name)} photoUrl={photoUrl} />
                  {name}
                </li>
              ))}
            </ul>
          </Section>
        )}
        {sponsors.length > 0 && (
          <Section title="Sponsors">
            <ul className={styles.sponsors}>
              {sponsors.map(({ name, url, isHost }) => (
                <li key={name}>
                  {url ? <a href={url}>{name}</a> : name}
                  {isHost && <span className={styles.quiet}> · Host</span>}
                </li>
              ))}
            </ul>
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

function WhenAndWhere({ event }: { event: MeetupDetails }) {
  const { venue, directions, mapUrl, joinUrl } = event;
  const starts = event.time.replace(" EAT", "");
  return (
    <ul className={styles.facts}>
      <li>
        <Icon name="event" />
        <div>
          <time dateTime={event.startsAt}>
            {event.day.weekday}, {event.date}
          </time>
          <p className={styles.quiet}>
            {starts} – {event.ends} EAT
            {venue && event.doorsOpen !== starts && `. Doors open at ${event.doorsOpen}.`}
          </p>
        </div>
      </li>
      <li>
        <Icon name={venue ? "locationOn" : "link"} />
        <div>
          {venue ?? "Online"}
          {directions && <p className={styles.quiet}>{directions}</p>}
          {mapUrl && (
            <p>
              <a href={mapUrl}>Open the map</a>
            </p>
          )}
          {!venue && !event.isOver && !event.isCancelled && (
            <p className={styles.quiet}>
              {joinUrl ? <a href={joinUrl}>Join the call</a> : "RSVP to get the link."}
            </p>
          )}
        </div>
      </li>
    </ul>
  );
}

function SessionRow({ session }: { session: Session }) {
  const { title, description, isBreak, format, time, room, speakers } = session;
  return (
    <li className={isBreak ? styles.break : undefined}>
      <p className={styles.time}>{time}</p>
      <div className={styles.session}>
        <h3>{title}</h3>
        {(format ?? room) && (
          <p className={styles.quiet}>{[format, room].filter(Boolean).join(" · ")}</p>
        )}
        {!isBreak && <p>{description}</p>}
        {speakers.length > 0 && (
          <ul className={styles.speakers} aria-label="Speakers">
            {speakers.map(({ id, name, about }) => (
              <li key={id}>
                <strong>{name}</strong>
                {about && <span className={styles.quiet}> · {about}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
