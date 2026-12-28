import { Icon } from "~/ui/icon";
import { badgeIcon, type Activity, type Badge } from "./activity";
import styles from "./journey.module.css";

export function Journey({ activity }: { activity: Activity }) {
  const numbers = [
    { label: "Meetups attended", value: activity.meetupsAttended },
    { label: "Sessions attended", value: activity.sessionsAttended },
    { label: "Topics explored", value: activity.topicsExplored },
  ];
  return (
    <dl className={styles.numbers}>
      {numbers.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Badges({ badges }: { badges: readonly Badge[] }) {
  return (
    <ul className={styles.badges}>
      {badges.map(({ id, name, description, icon, earnedAt }) => (
        <li key={id} className={earnedAt ? styles.earned : styles.locked}>
          <span className={styles.icon}>
            <Icon name={badgeIcon(icon)} />
            {!earnedAt && (
              <span className={styles.lock}>
                <Icon name="lock" />
              </span>
            )}
          </span>
          <span>
            <span className={styles.name}>{name}</span>
            <span className="visually-hidden">{earnedAt ? ", earned: " : ", locked: "}</span>
            <span className={styles.description}>{description}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
