import { Icon, type IconName } from "~/ui/icon";
import styles from "./what-we-do.module.css";

const activities: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "event",
    title: "Monthly meetups",
    text: "Two talks, pizza and a room full of people who get it. Last Saturday of every month in Nairobi.",
  },
  {
    icon: "code",
    title: "Workshops & codelabs",
    text: "Hands-on Compose, KMP and testing labs. Bring a laptop; mentors walk the room.",
  },
  {
    icon: "emojiEvents",
    title: "DevFest Nairobi",
    text: "Our biggest day of the year: 600 developers, two tracks and a hackathon every November.",
  },
];

export function WhatWeDo() {
  return (
    <section className={`page ${styles.section}`} aria-labelledby="what-we-do">
      <div className={styles.header}>
        <p className="overline">What we do</p>
        <h2 className="headline" id="what-we-do">
          Learn, build and share the stage
        </h2>
      </div>
      <ul className={styles.cards}>
        {activities.map(({ icon, title, text }) => (
          <li key={title}>
            <span className={styles.icon}>
              <Icon name={icon} />
            </span>
            <h3 className="title-large">{title}</h3>
            <p className={styles.text}>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
