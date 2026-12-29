import { Link } from "react-router";
import { DateTile } from "~/features/meetup/date-tile";
import rows from "~/features/meetup/events-page.module.css";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import styles from "./my-meetups.module.css";
import { managePath, newMeetupPath, seatsTaken, stageLabels, type ManagedMeetup } from "./organise";

type MyMeetupsProps = {
  // The latest date first. Null when they couldn't be loaded.
  meetups: readonly ManagedMeetup[] | null;
  // The calendar's address. Null when the site isn't connected to the backend.
  calendarFeed: string | null;
  wasRemoved: boolean;
};

export function MyMeetups({ meetups, calendarFeed, wasRemoved }: MyMeetupsProps) {
  const at = (...stages: ManagedMeetup["stage"][]) =>
    meetups?.filter(({ stage }) => stages.includes(stage)) ?? [];
  const drafts = at("draft");
  const upcoming = at("upcoming").reverse();
  const earlier = at("past", "cancelled");
  return (
    <TwoColumns
      notice={
        wasRemoved && (
          <InlineNote title="Meetup removed">It’s gone from the site and the app.</InlineNote>
        )
      }
      side={
        <>
          <BackLink to="/events">Events</BackLink>
          <header>
            <h1 className={rows.title}>Your meetups</h1>
            <p className={rows.quiet}>The ones you organise, on the site and in the app.</p>
          </header>
          <ButtonLink to={newMeetupPath}>
            <Icon name="add" />
            New meetup
          </ButtonLink>
          {calendarFeed && <CalendarLinks feed={calendarFeed} />}
        </>
      }
    >
      <Sections>
        {!meetups && (
          <InlineNote tone="error" title="Couldn’t load your meetups">
            Try again later.
          </InlineNote>
        )}
        {drafts.length > 0 && (
          <Section title="Drafts" note="Only its organisers see these">
            <List meetups={drafts} />
          </Section>
        )}
        {meetups && (
          <Section title="Upcoming">
            {upcoming.length > 0 ? (
              <List meetups={upcoming} />
            ) : (
              <p className={rows.quiet}>Nothing published yet. Members see a meetup once it is.</p>
            )}
          </Section>
        )}
        {earlier.length > 0 && (
          <Section title="Past and cancelled">
            <List meetups={earlier} />
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

function List({ meetups }: { meetups: readonly ManagedMeetup[] }) {
  return (
    <ul className={rows.list}>
      {meetups.map((meetup) => {
        const { id, title, stage, venue, time } = meetup;
        const isOver = stage === "past";
        const isCancelled = stage === "cancelled";
        return (
          <li key={id}>
            <DateTile meetup={{ ...meetup, isOver, isCancelled }} small />
            <div className={rows.event}>
              <Link to={managePath(id)}>{title}</Link>
              <p className={rows.note}>
                {venue ?? "Online"} · {time.replace(" EAT", "")}
              </p>
              {stage !== "draft" && <p className={rows.note}>{seatsTaken(meetup)}</p>}
            </div>
            {stage !== "upcoming" && <StatusBadge label={stageLabels[stage]} />}
            {stage === "upcoming" && !meetup.isAnnounced && (
              <StatusBadge label="Not announced yet" tone="primary" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

// Every published meetup is in it, so nothing has to be added by hand.
function CalendarLinks({ feed }: { feed: string }) {
  const address = feed.replace(/^https?:/, "webcal:");
  const google = `https://calendar.google.com/calendar/r?${new URLSearchParams({ cid: address })}`;
  return (
    <section className={styles.calendar}>
      <h2>Android254 calendar</h2>
      <p>
        Add it once, and every published meetup shows up in your calendar by itself. Changes can
        take a few hours to arrive.
      </p>
      <ul>
        <li>
          <a href={google} target="_blank" rel="noreferrer">
            Google Calendar
          </a>
        </li>
        <li>
          <a href={address}>Apple Calendar or Outlook</a>
        </li>
      </ul>
    </section>
  );
}
