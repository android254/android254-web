import { initialsOf, photoUrlOf } from "~/core/viewer";
import { checkInDeskPath } from "~/features/check-in/check-in";
import { eventPath } from "~/features/meetup/meetup";
import { meetupFeedbackPath } from "~/features/ratings/ratings";
import { writeUpdatePath } from "~/features/updates/updates";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import { AnnounceMeetup, CancelMeetup, PublishMeetup, RemoveMeetup } from "./meetup-actions";
import { agendaPath, newSessionPath, type Agenda } from "./agenda";
import { AgendaRow } from "./agenda-row";
import rows from "./agenda-page.module.css";
import styles from "./meetup-page.module.css";
import {
  copyMeetupPath,
  editMeetupPath,
  organisePath,
  seatsTaken,
  stageLabels,
  type ManagedMeetup,
  type MeetupActionResult,
} from "./organise";

// What was just done, from the page's address.
export type Done = "saved" | "posterFailed" | "published" | "announced" | "cancelled";

const notices: Record<Done, { title: string; text: string; tone?: "error" }> = {
  saved: { title: "Meetup saved", text: "The site and the app show the changes." },
  posterFailed: {
    title: "Saved, but without the poster",
    text: "Edit the meetup to try the poster again.",
    tone: "error",
  },
  published: { title: "Meetup published", text: "Members can RSVP. Announce it to tell them." },
  announced: { title: "Meetup announced", text: "" },
  cancelled: { title: "Meetup cancelled", text: "Everyone who RSVP’d is told." },
};

type MeetupPageProps = {
  meetup: ManagedMeetup;
  // Null when it couldn't be loaded.
  agenda: Agenda | null;
  done?: Done;
  // How many members were notified.
  notified?: number;
  result?: MeetupActionResult;
};

export function MeetupPage({ meetup, agenda, done, notified = 0, result }: MeetupPageProps) {
  const { id, title, stage, posterUrl, topics, organisers } = meetup;
  const isOpen = stage === "draft" || stage === "upcoming";
  const actions = { meetup, result };
  const notice = done && notices[done];
  return (
    <TwoColumns
      notice={
        notice && (
          <InlineNote title={notice.title} tone={notice.tone}>
            {done === "announced" &&
              `${notified} ${notified === 1 ? "member was" : "members were"} notified.`}
            {done === "saved" && stage === "draft"
              ? "Nobody else sees it until you publish it."
              : notice.text}
          </InlineNote>
        )
      }
      side={
        <>
          <BackLink to={organisePath}>Your meetups</BackLink>
          <header className={styles.header}>
            <StatusBadge
              label={stageLabels[stage]}
              tone={stage === "upcoming" ? "success" : "neutral"}
            />
            <h1>{title}</h1>
          </header>
          <Facts meetup={meetup} />
          {stage === "upcoming" && meetup.isToday && meetup.venue && (
            <div className={styles.next}>
              <ButtonLink to={checkInDeskPath(id)}>
                <Icon name="qrCodeScanner" />
                Check people in
              </ButtonLink>
            </div>
          )}
          <NextStep {...actions} />
          <div className={styles.buttons}>
            {isOpen && (
              <ButtonLink to={editMeetupPath(id)} emphasis="tonal">
                Edit
              </ButtonLink>
            )}
            {stage === "upcoming" && meetup.canRun && (
              <ButtonLink to={writeUpdatePath(id)} emphasis="tonal">
                Write an update
              </ButtonLink>
            )}
            <ButtonLink to={copyMeetupPath(id)} emphasis="outlined">
              Copy
            </ButtonLink>
            {stage !== "draft" && (
              <ButtonLink to={eventPath(id)} emphasis="text">
                View page
              </ButtonLink>
            )}
          </div>
        </>
      }
    >
      <Sections>
        {posterUrl && (
          <img className={styles.poster} src={posterUrl} alt="" width={1200} height={675} />
        )}
        <AgendaSection meetup={meetup} agenda={agenda} />
        {stage === "past" && (
          <Section
            title="Feedback"
            control={
              <ButtonLink to={meetupFeedbackPath(id)} emphasis="tonal">
                See feedback
              </ButtonLink>
            }
          >
            <p className={styles.quiet}>
              See how people rated the meetup, and screen the comments on each talk.
            </p>
          </Section>
        )}
        <Section title="About">
          <p className={styles.description}>{meetup.description}</p>
        </Section>
        <Section title="Topics">
          {topics.length > 0 ? (
            <ul className={styles.badges}>
              {topics.map((topic) => (
                <li key={topic.id}>
                  <StatusBadge label={topic.name} />
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.quiet}>None yet. They help members see what it’s about.</p>
          )}
        </Section>
        <Section title="Organisers">
          <ul className={styles.people}>
            {organisers.map(({ id: memberId, displayName, avatarUrl }) => (
              <li key={memberId}>
                <Avatar initials={initialsOf(displayName)} photoUrl={photoUrlOf(avatarUrl)} />
                {displayName}
              </li>
            ))}
          </ul>
        </Section>
        {(isOpen || meetup.goingCount === 0) && (
          <Section title="Not happening?">
            <p className={styles.quiet}>
              {meetup.goingCount > 0
                ? "People are going, so it can be cancelled but not removed."
                : "Nobody is going yet, so you can remove it."}
            </p>
            <div className={`${styles.buttons} ${styles.textButtons}`}>
              {stage === "upcoming" && <CancelMeetup {...actions} />}
              {meetup.goingCount === 0 && <RemoveMeetup {...actions} />}
            </div>
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

type NextStepProps = { meetup: ManagedMeetup; result?: MeetupActionResult };

// The one thing to do next, above everything else.
function NextStep(props: NextStepProps) {
  const { stage, isAnnounced } = props.meetup;
  if (stage === "draft") {
    return (
      <div className={styles.next}>
        <PublishMeetup {...props} />
        <p className={styles.quiet}>Only its organisers can see this draft.</p>
      </div>
    );
  }
  if (stage !== "upcoming") return null;
  if (isAnnounced) return <p className={styles.quiet}>Members have been told about it.</p>;
  return (
    <div className={styles.next}>
      <AnnounceMeetup {...props} />
      <p className={styles.quiet}>Members haven’t been told about it yet.</p>
    </div>
  );
}

type AgendaSectionProps = { meetup: ManagedMeetup; agenda: Agenda | null };

function AgendaSection({ meetup, agenda }: AgendaSectionProps) {
  const { id } = meetup;
  if (!agenda) {
    return (
      <Section title="Agenda" action={{ to: agendaPath(id), label: "Open the agenda" }}>
        <p className={styles.quiet}>Couldn’t load it. Check your connection and try again.</p>
      </Section>
    );
  }
  const { items, isOpen, canRun, isRunning } = agenda;
  const canChange = isOpen && canRun;
  const to = items.length > 0 ? agendaPath(id) : newSessionPath(id);
  const label =
    items.length === 0 ? "Add a session" : isRunning ? "Run the day" : "Edit the agenda";
  return (
    <Section
      title="Agenda"
      control={
        canChange && (
          <ButtonLink to={to} emphasis={isRunning ? "filled" : "tonal"}>
            {label}
          </ButtonLink>
        )
      }
    >
      {items.length > 0 ? (
        <ol className={rows.items}>
          {items.map((item) => (
            <AgendaRow key={item.id} item={item} />
          ))}
        </ol>
      ) : (
        <p className={styles.quiet}>Nothing on it yet. People see it on the meetup’s page.</p>
      )}
      {isOpen && !canRun && (
        <p className={styles.quiet}>
          Only this meetup’s own organisers can change it or send updates. Edit the meetup and save
          it to add yourself.
        </p>
      )}
    </Section>
  );
}

function Facts({ meetup }: { meetup: ManagedMeetup }) {
  const { startsAt, date, time, venue, stage } = meetup;
  return (
    <ul className={styles.facts}>
      <li>
        <Icon name="event" />
        <div>
          <time dateTime={startsAt}>{date}</time>
          <p className={styles.quiet}>{time}</p>
        </div>
      </li>
      <li>
        <Icon name={venue ? "locationOn" : "link"} />
        <div>{venue ?? "Online"}</div>
      </li>
      {stage !== "draft" && (
        <li>
          <Icon name="groups" />
          <div>{seatsTaken(meetup)}</div>
        </li>
      )}
    </ul>
  );
}
