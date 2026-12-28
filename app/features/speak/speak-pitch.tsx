import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { IconTile } from "~/ui/icon-tile";
import { StatusBadge } from "~/ui/status-badge";
import { speakerBenefits } from "./speaker-benefits";
import styles from "./speak-pitch.module.css";
import { stages } from "./stages";

const formats = [
  { title: "Lightning talk", text: "A quick hack, tool recap or library peek.", length: "15 min" },
  {
    title: "Full session",
    text: "A standard engineering talk with time for questions.",
    length: "35 min",
  },
  { title: "Workshop", text: "A hands-on, guided live-coding lab.", length: "60 min" },
  { title: "Panel discussion", text: "A moderator and two to four panelists.", length: "45 min" },
];

export function SpeakPitch({ canSubmit }: { canSubmit: boolean }) {
  return (
    <div className={`page ${styles.pitch}`}>
      <section className={styles.hero}>
        <div className={styles.intro}>
          <p className="overline">Call for Speakers · Open all year</p>
          <h1 className="display">Got a code story? Share it.</h1>
          <p className="lead">
            Speak at an Android254 meetup. First talk or fiftieth, pitch it in four short steps.
          </p>
          <div className={styles.action}>
            {canSubmit ? (
              <ButtonLink to="/speak/pitch">
                Submit a talk
                <Icon name="arrowForward" />
              </ButtonLink>
            ) : (
              <StatusBadge label="Submissions open soon" />
            )}
          </div>
        </div>
        <div className={styles.formats}>
          <h2 className="overline">Pick a format</h2>
          <ul>
            {formats.map(({ title, text, length }) => (
              <li key={title}>
                <div>
                  <p className={styles.name}>{title}</p>
                  <p className={styles.text}>{text}</p>
                </div>
                <StatusBadge label={length} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="how">
        <h2 className="headline" id="how">
          How it works
        </h2>
        <ol className={styles.stages}>
          {stages.map(({ title, text }, index) => (
            <li key={title}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <p className={styles.name}>{title}</p>
              <p className={styles.text}>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className={styles.section} aria-labelledby="why">
        <h2 className="headline" id="why">
          Why speak with us
        </h2>
        <ul className={styles.benefits}>
          {speakerBenefits.map(({ icon, title, text }) => (
            <li key={title}>
              <IconTile icon={icon} />
              <div>
                <p className={styles.name}>{title}</p>
                <p className={styles.text}>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
