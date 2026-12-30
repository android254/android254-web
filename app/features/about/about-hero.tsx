import type { ReactNode } from "react";
import { developerCount, foundedYear } from "./details";
import { EventCardFeatured } from "./event-card-featured";
import { eventPath, eventsPath, type Meetup, type Rsvp } from "~/features/meetup/meetup";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./about-hero.module.css";

type AboutHeroProps = {
  actions: ReactNode;
  meetup: Meetup | null;
  // Null when signed out, or when it couldn't be loaded.
  rsvp: Rsvp | null;
};

export function AboutHero({ actions, meetup, rsvp }: AboutHeroProps) {
  const answer = rsvp?.status === "none" ? null : rsvp;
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
            <ButtonLink to={meetup && !answer ? eventPath(meetup.id) : eventsPath}>
              {answer ? "See all events" : "Join the next meetup"}
              <Icon name="arrowForward" />
            </ButtonLink>
            {actions}
          </div>
        </div>
        <div className={styles.meetup}>
          <EventCardFeatured meetup={meetup} answer={answer} />
        </div>
      </div>
    </section>
  );
}
