import { Link } from "react-router";
import { BackLink } from "~/ui/back-link";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { TwoColumns } from "~/ui/two-columns";
import { FeedbackComments, type ScreeningResult } from "./feedback-comments";
import styles from "./feedback-page.module.css";
import { barsOf, talkFeedbackPath, type Feedback } from "./ratings";

// Who is reading, and what about.
export type Reader = "speaker" | "screening" | "meetup";

const notes: Record<Reader, string> = {
  speaker: "Organisers screen comments before you see them.",
  screening: "The speaker only sees the comments you show them, and never a name.",
  meetup: "Only organisers see this.",
};

type FeedbackPageProps = {
  reader: Reader;
  title: string;
  // Under the title, such as the speakers and the date.
  about: string;
  back: { to: string; label: string };
  feedback: Feedback;
  // The meetup's talks, each with its own feedback.
  talks?: { eventId: string; items: { id: string; title: string; speakers: string }[] };
  result?: ScreeningResult;
};

export function FeedbackPage(props: FeedbackPageProps) {
  const { reader, title, about, back, feedback, talks, result } = props;
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={back.to}>{back.label}</BackLink>
          <header>
            <p className="overline">{reader === "meetup" ? "Meetup feedback" : "Talk feedback"}</p>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.quiet}>{about}</p>
          </header>
          {feedback.ready && <Numbers feedback={feedback} />}
          <InlineNote title="Comments are anonymous">{notes[reader]}</InlineNote>
        </>
      }
    >
      <Sections>
        {feedback.ready ? (
          <>
            <Section title="How people rated it">
              <Bars feedback={feedback} />
            </Section>
            <Section title="What people said">
              <FeedbackComments comments={feedback.comments} result={result} />
            </Section>
          </>
        ) : (
          <Section title="Not enough ratings yet">
            <p className={styles.quiet}>
              Ratings show here once 5 or more people have rated, usually by the evening after the
              meetup.
            </p>
          </Section>
        )}
        {talks && talks.items.length > 0 && (
          <Section title="Feedback on each talk">
            <p className={styles.quiet}>
              Read the comments and choose which ones the speaker sees.
            </p>
            <ul className={styles.talks}>
              {talks.items.map(({ id, title: talk, speakers }) => (
                <li key={id}>
                  <Link to={talkFeedbackPath(talks.eventId, id)}>
                    <span>
                      <span className={styles.talk}>{talk}</span>
                      <span className={styles.speakers}>{speakers || "Organisers"}</span>
                    </span>
                    <Icon name="chevronRight" />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}

function Numbers({ feedback }: { feedback: Feedback }) {
  const { average, ratingCount, attendedCount, firstMeetupCount } = feedback;
  const numbers = [
    { name: "Average out of 5", value: average?.toFixed(1) },
    { name: "Ratings", value: ratingCount },
    { name: "Attended", value: attendedCount },
    { name: "First Android254 meetup", value: firstMeetupCount },
  ];
  return (
    <dl className={styles.numbers}>
      {numbers.map(({ name, value }) =>
        value === null || value === undefined ? null : (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}

function Bars({ feedback }: { feedback: Feedback }) {
  return (
    <ul className={styles.bars}>
      {barsOf(feedback).map(({ label, count, percent }) => (
        <li key={label}>
          <span className={styles.answer}>{label}</span>
          <span className={styles.quiet}>
            {percent}% · {count} {count === 1 ? "person" : "people"}
          </span>
          {/* The Content-Security-Policy blocks a width in a style attribute. */}
          <svg
            className={styles.track}
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <rect width={percent} height="1" />
          </svg>
        </li>
      ))}
    </ul>
  );
}
