import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { developerCount } from "./details";
import { SectionHeader } from "./section-header";
import styles from "./get-involved.module.css";

const ways = [
  {
    icon: "mic",
    title: "Speak at a meetup",
    text: "First talk? We pair you with a mentor and give you a rehearsal slot.",
    action: "Submit a talk",
    to: "/speak",
    style: styles.speak,
  },
  {
    icon: "business",
    title: "Sponsor a meetup",
    text: `Put your team in front of ${developerCount} developers and hire from the room.`,
    action: "Sponsor us",
    to: "/sponsor",
    style: styles.sponsor,
  },
  {
    icon: "star",
    title: "Keep it free",
    text: "Gifts cover venues, food and travel grants, published on our open ledger.",
    action: "Make a gift",
    to: "/donate",
    style: styles.give,
  },
] as const;

export function GetInvolved() {
  return (
    <section className={`page ${styles.section}`} aria-labelledby="get-involved">
      <SectionHeader
        id="get-involved"
        overline="Get involved"
        title="There’s a seat, a stage or a role for you"
      />
      <ul className={styles.cards}>
        {ways.map(({ icon, title, text, action, to, style }) => (
          <li key={to} className={style}>
            <Icon name={icon} />
            <h3 className="title-large">{title}</h3>
            <p>{text}</p>
            <div className={styles.action}>
              <ButtonLink to={to}>
                {action}
                <Icon name="arrowForward" />
              </ButtonLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
