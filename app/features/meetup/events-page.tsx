import { Link, useSearchParams } from "react-router";
import { BackLink } from "~/ui/back-link";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import { calendarOf, dayLabel, leadUpTo } from "./calendar";
import { DateTile } from "./date-tile";
import { EventCalendar } from "./event-calendar";
import styles from "./events-page.module.css";
import { eventPath, eventsPath, goingLabel, sessionsLabel, type MeetupSummary } from "./meetup";

type EventsPageProps = {
  // Null when they couldn't be loaded.
  meetups: { upcoming: readonly MeetupSummary[]; past: readonly MeetupSummary[] } | null;
  // The IDs of the ones the member is going to.
  goingTo: readonly string[];
  // The date in Nairobi, such as "2027-01-24".
  today: string;
};

export function EventsPage({ meetups, goingTo, today }: EventsPageProps) {
  const [search] = useSearchParams();
  const all = meetups ? [...meetups.upcoming, ...meetups.past] : [];
  const calendar = calendarOf(all, search, today);
  const { selected } = calendar;
  return (
    <TwoColumns
      side={
        <>
          <BackLink to="/">Home</BackLink>
          <header>
            <h1 className={styles.title}>Events</h1>
            <p className={styles.quiet}>
              Every meetup is free. RSVP, so there’s a seat for you. Times are in East Africa Time.
            </p>
          </header>
          {all.length > 0 && <EventCalendar calendar={calendar} goingTo={goingTo} today={today} />}
        </>
      }
    >
      <Sections>
        {!meetups && (
          <InlineNote tone="error" title="Couldn’t load the events">
            Try again later.
          </InlineNote>
        )}
        {selected && (
          <Section
            title={dayLabel(selected.date)}
            action={{ to: eventsPath, label: "Show all events" }}
          >
            <List meetups={selected.events} goingTo={goingTo} />
          </Section>
        )}
        {meetups && !selected && (
          <Section
            title="Upcoming"
            note={
              calendar.nextEvent ? `Next one ${leadUpTo(calendar.nextEvent, today)}` : undefined
            }
          >
            {meetups.upcoming.length > 0 ? (
              <List meetups={meetups.upcoming} goingTo={goingTo} />
            ) : (
              <p className={styles.quiet}>The next date isn’t set yet. Check back soon.</p>
            )}
          </Section>
        )}
        {meetups && !selected && meetups.past.length > 0 && (
          <Section title="Past">
            <List meetups={meetups.past} goingTo={goingTo} />
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

type ListProps = { meetups: readonly MeetupSummary[]; goingTo: readonly string[] };

function List({ meetups, goingTo }: ListProps) {
  return (
    <ul className={styles.list}>
      {meetups.map((meetup) => (
        <li key={meetup.id}>
          <DateTile meetup={meetup} small />
          <div className={styles.event}>
            <Link to={eventPath(meetup.id)}>{meetup.title}</Link>
            <p className={styles.note}>
              {meetup.isWorkshop && "Workshop · "}
              {meetup.venue ?? "Online"} · {meetup.time.replace(" EAT", "")}
            </p>
            <p className={styles.note}>{countsLabel(meetup)}</p>
          </div>
          {meetup.isCancelled && <StatusBadge label="Cancelled" />}
          {!meetup.isCancelled && !meetup.isOver && goingTo.includes(meetup.id) && (
            <StatusBadge label="You’re going" tone="success" />
          )}
        </li>
      ))}
    </ul>
  );
}

function countsLabel({ isCancelled, isOver, goingCount, sessionCount, seatsLeft }: MeetupSummary) {
  const sessions = sessionCount > 0 && sessionsLabel(sessionCount);
  if (isCancelled || isOver) return sessions;
  return [goingLabel(goingCount), sessions, seatsLeft === 0 && "Full"].filter(Boolean).join(" · ");
}
