import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Talk } from "~/features/speak/talk";
import { progressOf } from "~/features/speak/talk-progress";
import { talkPath, talksPath } from "~/features/speak/talk-steps";
import type { Topic } from "~/features/topics/topics";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon, type IconName } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import { EditPhoto } from "./edit-photo";
import {
  badgesOf,
  editProfilePath,
  editTopicsPath,
  profilePath,
  topicsOf,
  visibilities,
  visibilityOf,
  type Profile,
  type ProfileLink,
} from "./profile";
import { linkText } from "./profile-links";
import styles from "./profile-page.module.css";
import type { SaveResult } from "./autosave-section";
import { mentorshipSummary, type Activity } from "./activity";
import { Badges, Journey } from "./journey";
import { SavedSwitches } from "./saved-switches";
import { settingsPath, type Chapter } from "./settings";

const TALKS_SHOWN = 3;

export type Updated = "profile" | "topics";

type ProfilePageProps = {
  profile: Profile;
  topics: readonly Topic[];
  // Null when they couldn't be loaded.
  talks: readonly Talk[] | null;
  activity: Activity | null;
  chapters: readonly Chapter[];
  // What was just saved.
  updated?: Updated;
  // What came of saving the switches, on a page without scripts.
  result?: SaveResult;
};

export function ProfilePage(props: ProfilePageProps) {
  const { profile, topics, talks, activity, chapters, updated, result } = props;
  const chapter = chapters.find(({ id }) => id === profile.homeChapterId);
  const followed = topicsOf(profile, topics);
  return (
    <div className={styles.columns}>
      {updated && (
        <div className={styles.updated} role="status">
          <InlineNote title={updated === "profile" ? "Profile updated" : "Topics updated"}>
            The app shows it too, the next time it loads your profile.
          </InlineNote>
        </div>
      )}
      <Identity profile={profile} city={chapter?.city ?? null} />
      <div className={styles.sections}>
        {activity ? (
          <Section title="Your community journey" note={`${activity.season} season`}>
            <Journey activity={activity} />
          </Section>
        ) : (
          <InlineNote tone="error" title="Couldn’t load your journey and badges">
            Try again later.
          </InlineNote>
        )}
        <Section title="Topics" action={{ to: editTopicsPath, label: "Edit topics" }}>
          {followed.length > 0 ? (
            <ul className={styles.badges}>
              {followed.map(({ id, name }) => (
                <li key={id}>
                  <StatusBadge label={name} />
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.quiet}>Pick the ones you want to follow or speak about.</p>
          )}
        </Section>
        {activity && activity.badges.length > 0 && (
          <Section
            title="Badges"
            note={`${activity.badges.filter(({ earnedAt }) => earnedAt).length} of ${activity.badges.length} unlocked`}
          >
            <Badges badges={activity.badges} />
          </Section>
        )}
        <Section title="Your talks" action={{ to: talksPath, label: "All talks" }}>
          <Talks talks={talks} />
        </Section>
        {activity && (
          <Section title="Your mentorships">
            <p className={styles.quiet}>
              {mentorshipSummary(activity.mentorship)}. Find a mentor in the app, under Community.
            </p>
          </Section>
        )}
        <SavedSwitches
          title="How others see you"
          action={profilePath}
          group="visibility"
          options={visibilities}
          saved={visibilityOf(profile)}
          result={result}
        />
      </div>
    </div>
  );
}

function Identity({ profile, city }: { profile: Profile; city: string | null }) {
  const { displayName, headline, location, links } = profile;
  const badges = badgesOf(profile);
  return (
    <div className={styles.side}>
      <BackLink to="/">Home</BackLink>
      <EditPhoto profile={profile} />
      <header>
        <h1 className={styles.title}>{displayName}</h1>
        <p className={styles.quiet}>
          {[headline, location || city].filter(Boolean).join(" · ") ||
            "Add your role and city, so people know who they’re meeting."}
        </p>
      </header>
      {badges.length > 0 && (
        <ul className={styles.badges} aria-label="Badges">
          {badges.map(({ id, label }) => (
            <li key={id}>
              <StatusBadge label={label} tone="primary" />
            </li>
          ))}
        </ul>
      )}
      <div className={styles.buttons}>
        <ButtonLink to={editProfilePath} emphasis="tonal">
          Edit profile
        </ButtonLink>
        <ButtonLink to={settingsPath} emphasis="outlined">
          Settings
        </ButtonLink>
      </div>
      <Links links={links} />
    </div>
  );
}

const linkIcons: Record<ProfileLink["type"], { icon: IconName; label: string }> = {
  GITHUB: { icon: "github", label: "GitHub" },
  LINKEDIN: { icon: "work", label: "LinkedIn" },
  X: { icon: "link", label: "X" },
  WEBSITE: { icon: "link", label: "Website" },
  OTHER: { icon: "link", label: "Link" },
};

function Links({ links }: { links: readonly ProfileLink[] }) {
  const order = Object.keys(linkIcons);
  const safe = links
    .filter(({ url }) => /^https?:\/\//i.test(url))
    .sort((one, other) => order.indexOf(one.type) - order.indexOf(other.type));
  if (safe.length === 0) return null;
  return (
    <ul className={styles.links} aria-label="Links">
      {safe.map((link) => (
        <li key={link.type + link.url}>
          <a href={link.url} target="_blank" rel="noreferrer">
            <Icon name={linkIcons[link.type].icon} />
            <span>
              <span className="visually-hidden">{linkIcons[link.type].label}: </span>
              {linkText(link)}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

type SectionProps = {
  title: string;
  action?: { to: string; label: string };
  note?: string;
  children: ReactNode;
};

function Section({ title, action, note, children }: SectionProps) {
  return (
    <section>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {note && <span className={styles.state}>{note}</span>}
        {action && (
          <div className={styles.action}>
            <ButtonLink to={action.to} emphasis="text">
              {action.label}
            </ButtonLink>
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

function Talks({ talks }: { talks: readonly Talk[] | null }) {
  if (!talks) return <p className={styles.quiet}>Couldn’t load your talks. Try again later.</p>;
  if (talks.length === 0) {
    return (
      <p className={styles.quiet}>
        No talks yet. First-time speakers can get a mentor. <Link to="/speak">Submit a talk</Link>
      </p>
    );
  }
  return (
    <ul className={styles.rows}>
      {talks.slice(0, TALKS_SHOWN).map((talk) => (
        <li key={talk.id}>
          <Link to={talkPath(talk.id)}>{talk.title || "Untitled talk"}</Link>
          <span className={styles.state}>{progressOf(talk).state}</span>
        </li>
      ))}
    </ul>
  );
}
