import type { ReactNode } from "react";
import { developerCount, foundedYear } from "./details";
import { EventCardFeatured } from "./event-card-featured";
import { eventPath, eventsPath, type Meetup } from "~/features/meetup/meetup";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./about-hero.module.css";

type AboutHeroProps = { actions: ReactNode; meetup: Meetup | null };

export function AboutHero({ actions, meetup }: AboutHeroProps) {
  return (
    <section className={styles.hero}>
      <div className={`page ${styles.columns}`}>
        <div className={styles.content}>
          <p className="overline">Android254 · Since {foundedYear}</p>
          <h1 className="display">East Africa&rsquo;s home for Android and Kotlin developers</h1>
          <p className={styles.text}>
            We&rsquo;re a volunteer-run community of {developerCount} developers. Free monthly
            meetups and hands-on workshops, so you can learn from the people building the
            region&rsquo;s apps, and take the stage yourself.
          </p>
          <div className={styles.actions}>
            <ButtonLink to={meetup ? eventPath(meetup.id) : eventsPath}>
              Join the next meetup
              <Icon name="arrowForward" />
            </ButtonLink>
            {actions}
          </div>
        </div>
        <div className={styles.meetup}>
          <EventCardFeatured meetup={meetup} />
        </div>
      </div>
    </section>
  );
}
