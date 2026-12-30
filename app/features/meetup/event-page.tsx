import type { ReactNode } from "react";
import { useFresh } from "~/core/use-fresh";
import { initialsOf } from "~/core/viewer";
import { SaveIcon } from "~/features/saving/save-icon";
import { saveCountLabel, type SavedSessions } from "~/features/saving/saved-sessions";
import { UpdateList } from "~/features/updates/update-list";
import type { Update } from "~/features/updates/updates";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import styles from "./event-page.module.css";
import {
  eventPath,
  eventSessionsPath,
  eventsPath,
  goingLabel,
  seatsLabel,
  sessionsLabel,
  type MeetupDetails,
  type Rsvp,
  type Session,
} from "./meetup";
import { RsvpButton, type RsvpResult } from "./rsvp-button";

export type Rating = {
  path: string;
  // Such as "Fri 29 Jan".
  lastDay: string;
  isRated: boolean;
};

export const ratingNotices = ["sent", "closed"] as const;
type RatingNotice = (typeof ratingNotices)[number];

const notices: Record<RatingNotice, { title: string; text: string }> = {
  sent: {
    title: "Thanks for your feedback",
    text: "Speakers and organisers see it without your name.",
  },
  closed: {
    title: "You can’t rate this meetup",
    text: "Ratings are for people who came, and close a few days after the meetup.",
  },
};

type EventPageProps = {
  event: MeetupDetails;
  rsvp: Rsvp | null;
  signedIn: boolean;
  // Where its organisers change it. Null for everyone else.
  managePath: string | null;
  // Null for someone who doesn't need one to get in.
  ticketPath?: string | null;
  // Null for someone who can't rate it.
  rating?: Rating | null;
  // From its organisers. Empty for someone who isn't going.
  updates?: readonly Update[];
  // Null for visitors, and once it's over.
  saved?: SavedSessions | null;
  // The session that couldn't be saved.
  unsavedId?: string | null;
  ratingNotice?: RatingNotice;
  result?: RsvpResult;
};

export function EventPage(props: EventPageProps) {
  const {
    event,
    rsvp,
    signedIn,
    managePath,
    ticketPath,
    rating,
    updates = [],
    saved,
    unsavedId,
  } = props;
  const { ratingNotice, result } = props;
  const { description, posterUrl, topics, organisers, sponsors } = event;
  const isOn = event.isToday && !event.isOver && !event.isCancelled;
  const sessions = useFresh(isOn ? eventSessionsPath(event.id) : null, event.sessions);
  const notice = ratingNotice && notices[ratingNotice];
  return (
    <TwoColumns
      notice={notice && <InlineNote title={notice.title}>{notice.text}</InlineNote>}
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
          {ticketPath && <ButtonLink to={ticketPath}>Show my ticket</ButtonLink>}
          {event.isOver && !event.isCancelled && <StatusBadge label="This event is over" />}
          {rating && (
            <div className={styles.rating}>
              <ButtonLink to={rating.path} emphasis={rating.isRated ? "tonal" : "filled"}>
                {rating.isRated ? "Change your ratings" : "Rate this meetup"}
              </ButtonLink>
              <p className={styles.quiet}>Until {rating.lastDay}. About 30 seconds.</p>
            </div>
          )}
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
        {updates.length > 0 && (
          <div id="updates">
            <Section title="Updates">
              <UpdateList updates={updates} />
            </Section>
          </div>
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
        <Programme
          sessions={sessions}
          isOn={isOn}
          savingOf={(session) =>
            saved && (
              <SessionSaving
                eventId={event.id}
                session={session}
                saved={saved}
                hasFailed={session.id === unsavedId}
              />
            )
          }
        />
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
  const { venue, directions, mapUrl, joinUrl, doorsOpen } = event;
  return (
    <ul className={styles.facts}>
      <li>
        <Icon name="event" />
        <div>
          <time dateTime={event.startsAt}>
            {event.day.weekday} {event.date}
          </time>
          <p className={styles.quiet}>
            {event.hours}
            {venue && doorsOpen && `. Doors open at ${doorsOpen}.`}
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

type SessionSavingProps = {
  eventId: string;
  session: Session;
  saved: SavedSessions;
  hasFailed: boolean;
};

// Speakers don't save their own session. They see how many people did.
function SessionSaving({ eventId, session, saved, hasFailed }: SessionSavingProps) {
  const { id, title } = session;
  const count = saved.counts[id];
  if (count !== undefined) {
    return count > 0 ? <p className={styles.quiet}>{saveCountLabel(count)}</p> : null;
  }
  return (
    <SaveIcon
      action={eventPath(eventId)}
      title={title}
      isSaved={saved.savedIds.includes(id)}
      hasFailed={hasFailed}
    >
      <input type="hidden" name="sessionId" value={id} />
    </SaveIcon>
  );
}

type ProgrammeProps = {
  sessions: Session[];
  isOn: boolean;
  // How it's saved, beside its title.
  savingOf: (session: Session) => ReactNode;
};

function Programme({ sessions, isOn, savingOf }: ProgrammeProps) {
  const talks = sessions.filter(({ isBreak }) => !isBreak);
  const room = sharedRoom(talks);
  const note = [talks.length > 0 && sessionsLabel(talks.length), room].filter(Boolean).join(" · ");
  return (
    <Section title="Sessions" note={note || undefined}>
      {sessions.length > 0 ? (
        <ol className={styles.sessions}>
          {sessions.map((session) =>
            session.isBreak ? (
              <li key={session.id} className={styles.break}>
                <p className={styles.time}>{session.time}</p>
                <h3>{session.title}</h3>
                {isOn && session.isLive && <StatusBadge label="Live now" tone="success" />}
              </li>
            ) : (
              <SessionRow
                key={session.id}
                session={session}
                showRoom={!room}
                isOn={isOn}
                saving={savingOf(session)}
              />
            ),
          )}
        </ol>
      ) : (
        <p className={styles.quiet}>The programme isn’t out yet.</p>
      )}
    </Section>
  );
}

// The room that every session is in, so it's only said once.
function sharedRoom(sessions: Session[]): string | null {
  const [first, ...others] = sessions;
  if (!first || others.length === 0) return null;
  return others.every(({ room }) => room === first.room) ? first.room : null;
}

type SessionRowProps = {
  session: Session;
  showRoom: boolean;
  isOn: boolean;
  saving: ReactNode;
};

function SessionRow({ session, showRoom, isOn, saving }: SessionRowProps) {
  const { title, description, format, time, room, speakers } = session;
  const details = [format, showRoom && room].filter(Boolean).join(" · ");
  return (
    <li>
      <p className={styles.time}>{time}</p>
      <div className={styles.session}>
        <div className={styles.heading}>
          <h3>{title}</h3>
          {saving}
        </div>
        {isOn && session.isLive && (
          <p>
            <StatusBadge label="Live now" tone="success" />
          </p>
        )}
        {details && <p className={styles.quiet}>{details}</p>}
        <p>{description}</p>
        {speakers.length > 0 && (
          <ul className={styles.speakers} aria-label="Speakers">
            {speakers.map(({ id, name, about, photoUrl }) => (
              <li key={id}>
                <Avatar initials={initialsOf(name)} photoUrl={photoUrl} size="large" />
                <div>
                  <p>{name}</p>
                  {about && <p className={styles.about}>{about}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
