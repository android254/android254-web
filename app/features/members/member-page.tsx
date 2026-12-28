import { Link } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { eventPath } from "~/features/meetup/meetup";
import { ProfileLinks } from "~/features/profile/profile-link-list";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { Icon } from "~/ui/icon";
import { IconTile } from "~/ui/icon-tile";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import { AskToMentor } from "./ask-to-mentor";
import { ConnectionActions } from "./connection-actions";
import { isAboutConnection, type Connection, type MemberResult } from "./connections";
import styles from "./member-page.module.css";
import type { MemberDetails, TalkRow } from "./members";
import { SafetyActions } from "./safety-actions";

const PHOTO_PIXELS = 192;

type MemberPageProps = {
  member: MemberDetails;
  // Null when they couldn't be loaded.
  talks: readonly TalkRow[] | null;
  hasAsked: boolean;
  connection: Connection | null;
  // The page it was opened from.
  back: { to: string; label: string };
  // From a page that loads again without scripts.
  result?: MemberResult;
};

export function MemberPage(props: MemberPageProps) {
  const { member, talks, hasAsked, connection, back, result } = props;
  const { name, avatarUrl, about, tags, links, inCommon, otherTopics, acceptsMentees } = member;
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={back.to}>{back.label}</BackLink>
          <Avatar
            initials={initialsOf(name)}
            photoUrl={photoUrlOf(avatarUrl, PHOTO_PIXELS)}
            size="extraLarge"
          />
          <header>
            <h1 className={styles.title}>{name}</h1>
            {about && <p className={styles.quiet}>{about}</p>}
          </header>
          {tags.length > 0 && (
            <ul className={styles.badges} aria-label="Badges">
              {tags.map(({ id, label }) => (
                <li key={id}>
                  <StatusBadge label={label} tone="primary" />
                </li>
              ))}
            </ul>
          )}
          <ConnectionActions
            member={member}
            connection={connection}
            result={result && isAboutConnection(result) ? result : undefined}
          />
          <ProfileLinks links={links} />
        </>
      }
    >
      <Sections>
        {inCommon.length > 0 && <Topics title="Topics you share" names={inCommon} />}
        {(otherTopics.length > 0 || inCommon.length === 0) && (
          <Topics title={inCommon.length > 0 ? "Other topics" : "Topics"} names={otherTopics} />
        )}
        {(!talks || talks.length > 0) && (
          <Section title="Talks">
            <Talks talks={talks} />
          </Section>
        )}
        {acceptsMentees && <AskToMentor member={member} hasAsked={hasAsked} result={result} />}
        <SafetyActions member={member} result={result} />
      </Sections>
    </TwoColumns>
  );
}

function Topics({ title, names }: { title: string; names: readonly string[] }) {
  return (
    <Section title={title}>
      {names.length > 0 ? (
        <ul className={styles.badges}>
          {names.map((name) => (
            <li key={name}>
              <StatusBadge label={name} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.quiet}>None picked yet.</p>
      )}
    </Section>
  );
}

function Talks({ talks }: { talks: readonly TalkRow[] | null }) {
  if (!talks) {
    return (
      <InlineNote tone="error" title="Couldn’t load the talks">
        Try again later.
      </InlineNote>
    );
  }
  return (
    <ul className={styles.talks}>
      {talks.map(({ id, eventId, title, when, about }) => (
        <li key={id}>
          <IconTile icon="mic" size="small" />
          <div>
            <p className={styles.note}>{when}</p>
            <h3 className={styles.talk}>
              <Link to={eventPath(eventId)}>{title}</Link>
            </h3>
            <p className={styles.note}>{about}</p>
          </div>
          <Icon name="chevronRight" />
        </li>
      ))}
    </ul>
  );
}
