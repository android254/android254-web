import { ButtonLink } from "~/ui/button";
import { IconTile } from "~/ui/icon-tile";
import { SectionHeader } from "./section-header";
import styles from "./photo-gallery.module.css";

export function PhotoGallery({ contactEmail }: { contactEmail: string | null }) {
  return (
    <section className={`page ${styles.section}`} aria-labelledby="photo-gallery">
      <SectionHeader
        id="photo-gallery"
        overline="Moments"
        title="From our meetups"
        text="DevFest, workshops and Kotlin nights, as they happened."
      />
      <div className={styles.empty}>
        <IconTile icon="groups" size="large" />
        <h3 className="title-large">Photos are on their way</h3>
        <p className={styles.text}>
          We’re collecting shots from DevFest and recent meetups. Got some? Share them and we’ll
          credit you.
        </p>
        {contactEmail && (
          <ButtonLink to={`mailto:${contactEmail}?subject=Meetup%20photos`} emphasis="outlined">
            Share your photos
          </ButtonLink>
        )}
      </div>
    </section>
  );
}
