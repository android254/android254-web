import { initialsOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { ButtonLink } from "~/ui/button";
import { Marquee } from "./marquee";
import { season, type Organiser, type Partner } from "./people";
import { SectionHeader } from "./section-header";
import styles from "./organisers-and-partners.module.css";

type OrganisersAndPartnersProps = { organisers: Organiser[]; partners: Partner[] };

export function OrganisersAndPartners({ organisers, partners }: OrganisersAndPartnersProps) {
  if (organisers.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="people">
      <div className={`page ${styles.content}`}>
        <SectionHeader
          id="people"
          overline="The people behind it"
          title="Run by volunteers, backed by partners"
        />
        <div className={styles.organisers}>
          <p className="overline">Organisers · {season} season</p>
          <Marquee label="Organisers" fewestToMove={6}>
            {organisers.map(({ name, role, photoUrl }) => (
              <li key={name} className={styles.organiser}>
                <Avatar initials={initialsOf(name)} photoUrl={photoUrl} size="large" />
                <div>
                  <p className={styles.name}>{name}</p>
                  <p className={styles.role}>{role}</p>
                </div>
              </li>
            ))}
          </Marquee>
        </div>
        {partners.length > 0 && (
          <div className={styles.partners}>
            <p className="overline">Partners · {season} season</p>
            <Marquee label="Partners" fewestToMove={10}>
              {partners.map(({ name, logoUrl, darkBackground }) => (
                <li key={name} className={`${styles.partner} ${darkBackground ? styles.dark : ""}`}>
                  <img src={logoUrl} alt={name} />
                </li>
              ))}
            </Marquee>
          </div>
        )}
        <div className={styles.action}>
          <ButtonLink to="/sponsor" emphasis="outlined">
            Become a sponsor
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
