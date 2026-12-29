import { eventsPath } from "~/features/meetup/meetup";
import { ButtonLink } from "~/ui/button";
import { Icon, type IconName } from "~/ui/icon";
import { IconTile } from "~/ui/icon-tile";
import { SectionHeader } from "./section-header";
import styles from "./what-we-do.module.css";

type Activity = {
  icon: IconName;
  title: string;
  text: string;
  link?: { to: string; label: string };
};

const activities: Activity[] = [
  {
    icon: "event",
    title: "Monthly meetups",
    text: "Two talks, pizza and a room full of people who get it. Last Saturday of every month in Nairobi.",
    link: { to: eventsPath, label: "See upcoming meetups" },
  },
  {
    icon: "code",
    title: "Workshops & codelabs",
    text: "Hands-on Compose, KMP and testing labs. Bring a laptop; mentors walk the room.",
  },
];

export function WhatWeDo() {
  return (
    <section className={`page ${styles.section}`} aria-labelledby="what-we-do">
      <SectionHeader
        id="what-we-do"
        overline="What we do"
        title="Learn, build and share the stage"
      />
      <ul className={styles.cards}>
        {activities.map(({ icon, title, text, link }) => (
          <li key={title}>
            <IconTile icon={icon} />
            <h3 className="title-large">{title}</h3>
            <p className={styles.text}>{text}</p>
            {link && (
              <div className={styles.link}>
                <ButtonLink to={link.to} emphasis="text">
                  {link.label}
                  <Icon name="arrowForward" />
                </ButtonLink>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
