import { useEffect, useRef, useState } from "react";
import { eventPath } from "~/features/meetup/meetup";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import type { QrDrawing, Ticket } from "./ticket";
import styles from "./ticket-page.module.css";
import { useCheckIn } from "./use-check-in";

export function TicketPage({ ticket }: { ticket: Ticket }) {
  const { eventId, eventTitle, when, day, attendeeName, entry, shortCode, qr } = ticket;
  const checkedIn = useCheckIn(ticket);
  // Someone who opens the page once they're in has been welcomed already.
  const [wasWaiting] = useState(!ticket.checkedIn);
  const isWelcome = wasWaiting && checkedIn?.isRecent === true;

  const welcome = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isWelcome) welcome.current?.scrollIntoView({ block: "nearest" });
  }, [isWelcome]);

  return (
    <TwoColumns
      side={
        <>
          <BackLink to={eventPath(eventId)}>{eventTitle}</BackLink>
          <h1 className={styles.title}>Your ticket</h1>
        </>
      }
    >
      <div className={styles.main}>
        <div ref={welcome} className={styles.welcome} role="status">
          {isWelcome && (
            <InlineNote
              tone="success"
              title={`Welcome to ${eventTitle}, ${firstNameOf(attendeeName)}!`}
            >
              You’re checked in.
            </InlineNote>
          )}
        </div>
        {isWelcome && <ButtonLink to={eventPath(eventId)}>See the sessions</ButtonLink>}
        <article className={styles.ticket} aria-label="Ticket">
          <p className="overline">Your ticket · {day}</p>
          {checkedIn && <StatusBadge tone="success" label={`Checked in · ${checkedIn.time}`} />}
          <QrCode qr={qr} label="Your ticket’s QR code" />
          <h2 className={styles.name}>{attendeeName}</h2>
          <p className={styles.detail}>
            {eventTitle} · {when}
          </p>
          <p className={styles.footer}>
            Free entry · {entry} · #{shortCode}
          </p>
        </article>
        {!checkedIn && (
          <InlineNote title="Show this at the door">
            Turn your screen’s brightness up. Open this page before you leave, in case you have no
            connection there. An organiser can also type your code, {shortCode}.
          </InlineNote>
        )}
      </div>
    </TwoColumns>
  );
}

const firstNameOf = (name: string) => name.trim().split(/\s+/)[0];

function QrCode({ qr, label }: { qr: QrDrawing; label: string }) {
  return (
    <svg
      className={styles.qr}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <path d={qr.path} />
    </svg>
  );
}
