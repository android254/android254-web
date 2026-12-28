import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./conduct-and-contact.module.css";

export function ConductAndContact({ contactEmail }: { contactEmail: string | null }) {
  const [mailbox, domain] = contactEmail?.split("@") ?? [];
  return (
    <div className={`page ${styles.columns}`}>
      <section className={styles.conduct} aria-labelledby="conduct">
        <p className="overline">Our code of conduct</p>
        <h2 className="headline" id="conduct">
          Everyone is welcome here
        </h2>
        <p className={styles.text}>
          Respectful, harassment-free and beginner-friendly, at every meetup, online and in the app.
          Organisers act on every report within 24 hours.
        </p>
        <ButtonLink to="/code-of-conduct" emphasis="outlined">
          Read the code of conduct
        </ButtonLink>
      </section>
      {contactEmail && (
        <section className={styles.contact} aria-labelledby="contact">
          <p className="overline" id="contact">
            Talk to a human
          </p>
          <div className={styles.addresses}>
            <a href={`mailto:${contactEmail}`}>
              <span className={styles.icon}>
                <Icon name="campaign" />
              </span>
              <span className={styles.address}>
                <span className={styles.name}>General</span>
                <span className={styles.email}>
                  {mailbox}@<wbr />
                  {domain}
                </span>
              </span>
              <Icon name="chevronRight" />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
