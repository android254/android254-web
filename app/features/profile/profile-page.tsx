import type { ReactNode } from "react";
import { Link } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import type { Talk } from "~/features/speak/talk";
import { progressOf } from "~/features/speak/talk-progress";
import { talkPath, talksPath } from "~/features/speak/talk-steps";
import type { Topic } from "~/features/topics/topics";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { Icon, type IconName } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import {
  editProfilePath,
  editTopicsPath,
  topicsOf,
  visibilities,
  VISIBILITY_ID,
  type Profile,
  type ProfileLink,
} from "./profile";
import { linkText } from "./profile-links";
import styles from "./profile-page.module.css";

const PHOTO_PIXELS = 192;
const TALKS_SHOWN = 3;

export type Updated = "profile" | "topics";

type ProfilePageProps = {
  profile: Profile;
  topics: readonly Topic[];
  // Null when they couldn't be loaded.
  talks: readonly Talk[] | null;
  // What was just saved.
  updated?: Updated;
  // The sign-out button, which belongs to the shell.
  signOut: ReactNode;
};

export function ProfilePage({ profile, topics, talks, updated, signOut }: ProfilePageProps) {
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
      <Identity profile={profile} />
      <div className={styles.sections}>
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
        <Section title="Your talks" action={{ to: talksPath, label: "My talks" }}>
          <Talks talks={talks} />
        </Section>
        <Section
          title="How others see you"
          action={{ to: `${editProfilePath}#${VISIBILITY_ID}`, label: "Change" }}
        >
          <ul className={styles.rows}>
            {visibilities.map(({ name, title }) => (
              <li key={name}>
                {title}
                <span className={`${styles.state} ${profile[name] ? styles.on : ""}`}>
                  {profile[name] ? "On" : "Off"}
                </span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Account">
          <p className={styles.quiet}>
            You sign in with GitHub, as {profile.githubHandle}. It’s the same account as in the app.
          </p>
          <div className={styles.account}>
            {signOut}
            <Link to="/delete-account">Delete your account</Link>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Identity({ profile }: { profile: Profile }) {
  const { displayName, headline, location, tags, links } = profile;
  return (
    <div className={styles.side}>
      <BackLink to="/">Home</BackLink>
      <Avatar
        initials={initialsOf(displayName)}
        photoUrl={photoUrlOf(profile.avatarUrl, PHOTO_PIXELS)}
        size="extraLarge"
      />
      <header>
        <h1 className={styles.title}>{displayName}</h1>
        <p className={styles.quiet}>
          {[headline, location].filter(Boolean).join(" · ") ||
            "Add your role and city, so people know who they’re meeting."}
        </p>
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
      <ButtonLink to={editProfilePath} emphasis="tonal">
        Edit profile
      </ButtonLink>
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
  children: ReactNode;
};

function Section({ title, action, children }: SectionProps) {
  return (
    <section>
      <div className={styles.heading}>
        <h2>{title}</h2>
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
