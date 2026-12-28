import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { SponsorBenefits } from "./sponsor-benefits";
import styles from "./sponsor-pitch.module.css";

export function SponsorPitch({ contactEmail }: { contactEmail: string | null }) {
  return (
    <div className={`page ${styles.pitch}`}>
      <section className={styles.intro}>
        <p className="overline">Sponsor Android254</p>
        <h1 className="headline">Meet East Africa’s Android developers</h1>
        <p className={styles.text}>
          Sponsors pay for venues, food and travel so every meetup stays free. In return you get in
          front of the people who build the region’s apps.
        </p>
        {contactEmail && (
          <div className={styles.action}>
            <ButtonLink to={`mailto:${contactEmail}?subject=Sponsoring%20Android254`}>
              Become a sponsor
              <Icon name="arrowForward" />
            </ButtonLink>
          </div>
        )}
      </section>
      <SponsorBenefits />
      <InlineNote title="Our privacy promise">
        Sponsors never get member names, emails or contact lists. Members choose if they share their
        profile with you at a booth.
      </InlineNote>
    </div>
  );
}
