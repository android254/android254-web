import { Link } from "react-router";
import { useHasScripts } from "~/core/has-scripts";
import { useFresh } from "~/core/use-fresh";
import { firstNameOf } from "~/core/viewer";
import { checkInDeskPath } from "~/features/check-in/check-in";
import { eventPath } from "~/features/meetup/meetup";
import { managePath } from "~/features/organise/organise";
import { QrCode } from "~/features/ticket/qr-code";
import { ticketPath, type Ticket } from "~/features/ticket/ticket";
import { useCheckIn } from "~/features/ticket/use-check-in";
import { UpdateList } from "~/features/updates/update-list";
import { updatesPath } from "~/features/updates/updates";
import { ButtonLink } from "~/ui/button";
import { CopyButton } from "~/ui/copy-button";
import { Icon } from "~/ui/icon";
import { Section, Sections } from "~/ui/section";
import { TwoColumns } from "~/ui/two-columns";
import { meetupDayPath, type DaySession, type MeetupDay } from "./meetup-day";
import styles from "./meetup-day-page.module.css";

type MeetupDayPageProps = {
  day: MeetupDay;
  // Null when it couldn't be loaded.
  name: string | null;
  isOrganising: boolean;
};

export function MeetupDayPage({ day: loaded, name, isOrganising }: MeetupDayPageProps) {
  const day = useFresh(meetupDayPath(loaded.eventId), loaded);
  const { eventId, title, doorsOpen, update, ticket, now, next, venue, host } = day;
  return (
    <TwoColumns
      side={
        <>
          <header>
            <p className="overline">Today · Doors open {doorsOpen}</p>
            <h1 className={styles.title}>It’s meetup day{name && `, ${firstNameOf(name)}`}</h1>
            <p className={styles.quiet}>{title}</p>
          </header>
          {/* Before their own ticket, as the door is their first job. */}
          {isOrganising && (
            <div className={styles.organiser}>
              <p className={styles.quiet}>Scan tickets, or type their codes.</p>
              <ButtonLink to={checkInDeskPath(eventId)}>
                <Icon name="qrCodeScanner" />
                Check people in
              </ButtonLink>
              <ButtonLink to={managePath(eventId)} emphasis="tonal">
                Manage meetup
              </ButtonLink>
            </div>
          )}
          <TicketCard ticket={ticket} />
        </>
      }
    >
      <Sections>
        {update && (
          <Section title="Update" action={{ to: updatesPath(eventId), label: "See all" }}>
            <UpdateList updates={[update]} />
          </Section>
        )}
        {(now || next) && (
          <Section title="Sessions" action={{ to: eventPath(eventId), label: "See all" }}>
            <ol className={styles.sessions}>
              {now && <SessionRow label="Now" session={now} isLive />}
              {next && <SessionRow label="Next" session={next} />}
            </ol>
          </Section>
        )}
        <Section title="At the venue">
          <Venue venue={venue} />
        </Section>
        {host && (
          <Section title="Today’s host">
            <p>{host.url ? <a href={host.url}>{host.name}</a> : host.name}</p>
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

// Shrinks once they're in, so the Wi-Fi and the sessions move up on a phone.
function TicketCard({ ticket }: { ticket: Ticket }) {
  const checkedIn = useCheckIn(ticket);
  const path = ticketPath(ticket.eventId);
  return (
    <>
      <p className="visually-hidden" role="status">
        {checkedIn && "You’re checked in."}
      </p>
      {checkedIn ? (
        <Link className={styles.checkedIn} to={path}>
          <Icon name="checkCircle" />
          <span>Checked in · {checkedIn.time}</span>
          <span className="visually-hidden">. Open your ticket</span>
          <Icon name="chevronRight" />
        </Link>
      ) : (
        <article className={styles.ticket} aria-label="Your ticket">
          <QrCode qr={ticket.qr} />
          <p className={styles.attendee}>{ticket.attendeeName}</p>
          <p className={styles.quiet}>Show this at the door · #{ticket.shortCode}</p>
          <ButtonLink to={path} emphasis="tonal">
            Open my ticket
          </ButtonLink>
        </article>
      )}
    </>
  );
}

type SessionRowProps = { label: string; session: DaySession; isLive?: boolean };

function SessionRow({ label, session, isLive = false }: SessionRowProps) {
  return (
    <li className={isLive ? styles.live : undefined}>
      <p className="overline">
        {label} · {session.time}
      </p>
      <h3>{session.title}</h3>
      {session.details && <p className={styles.quiet}>{session.details}</p>}
    </li>
  );
}

function Venue({ venue }: { venue: MeetupDay["venue"] }) {
  const { name, address, directions, mapUrl, wifi } = venue;
  const hasScripts = useHasScripts();
  return (
    <ul className={styles.facts}>
      <li>
        <Icon name="locationOn" />
        <div>
          <p>
            {name}, {address}
          </p>
          {directions && <p className={styles.quiet}>{directions}</p>}
          {mapUrl && <a href={mapUrl}>Open the map</a>}
        </div>
      </li>
      {wifi && (
        <li>
          <Icon name="wifi" />
          <div>
            <p>Wi-Fi: {wifi.network}</p>
            <p className={styles.quiet}>
              Password: <span className={styles.password}>{wifi.password}</span>
            </p>
          </div>
          {hasScripts && <CopyButton text={wifi.password} label="Copy the Wi-Fi password" />}
        </li>
      )}
    </ul>
  );
}
