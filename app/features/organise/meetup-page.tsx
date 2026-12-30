import { initialsOf, photoUrlOf } from "~/core/viewer";
import { eventPath } from "~/features/meetup/meetup";
import { meetupFeedbackPath } from "~/features/ratings/ratings";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import { AnnounceMeetup, CancelMeetup, PublishMeetup, RemoveMeetup } from "./meetup-actions";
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
  done?: Done;
  // How many members were notified.
  notified?: number;
  result?: MeetupActionResult;
};

export function MeetupPage({ meetup, done, notified = 0, result }: MeetupPageProps) {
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
          <div className={styles.buttons}>
            {isOpen && (
              <ButtonLink to={editMeetupPath(id)} emphasis="tonal">
                Edit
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
        {stage === "draft" && (
          <Section title="Ready to publish?" control={<PublishMeetup {...actions} />}>
            <p className={styles.quiet}>Only its organisers can see this draft.</p>
          </Section>
        )}
        {stage === "upcoming" && (
          <Section
            title="Announcement"
            note={meetup.isAnnounced ? "Sent" : undefined}
            control={meetup.isAnnounced ? undefined : <AnnounceMeetup {...actions} />}
          >
            {!meetup.isAnnounced && (
              <p className={styles.preview}>
                Not sent yet. This is what everyone in the chapter will get.
              </p>
            )}
            <Announcement meetup={meetup} />
          </Section>
        )}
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

// As members see it on their phones. The backend writes the same.
function Announcement({ meetup }: { meetup: ManagedMeetup }) {
  const { title, day, starts, venueName } = meetup;
  const place = venueName ? `at ${venueName}` : "online";
  return (
    <div className={styles.notification}>
      <Icon name="notifications" />
      <div>
        <p>
          <strong>{title}</strong>
        </p>
        <p className={styles.quiet}>
          New meetup on {day.weekday} {day.date} {day.month} at {starts}, {place}. RSVP to save your
          spot.
        </p>
      </div>
    </div>
  );
}
