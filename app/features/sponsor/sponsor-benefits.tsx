import type { IconName } from "~/ui/icon";
import { IconTile } from "~/ui/icon-tile";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./sponsor-benefits.module.css";

type Benefit = { icon: IconName; title: string; text: string; comingLater?: boolean };

const benefits: Benefit[] = [
  {
    icon: "campaign",
    title: "Visibility",
    text: "Your logo on stage, on every event page and in the app’s sponsor rail.",
  },
  {
    icon: "work",
    title: "Talent",
    text: "Featured roles on the Jobs board and a booth at meetups. A nominee can pitch a talk; it’s reviewed blind like any other.",
  },
  {
    icon: "groups",
    title: "Engagement",
    text: "Sponsored challenges and booth check-ins inside the app.",
    comingLater: true,
  },
  {
    icon: "trendingUp",
    title: "Insights",
    text: "A quarterly impact report: views, saves and applies on your roles. Aggregates only.",
    comingLater: true,
  },
];

export function SponsorBenefits() {
  return (
    <section className={styles.section} aria-labelledby="benefits">
      <div className={styles.header}>
        <p className="overline">What you get</p>
        <h2 className="headline" id="benefits">
          Four ways sponsors benefit
        </h2>
      </div>
      <ul className={styles.cards}>
        {benefits.map(({ icon, title, text, comingLater }) => (
          <li key={title}>
            <div className={styles.title}>
              <IconTile icon={icon} size="small" />
              <h3 className="title-large">{title}</h3>
              {comingLater && <StatusBadge label="Coming later" />}
            </div>
            <p className={styles.text}>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
