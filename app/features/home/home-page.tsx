import { Link } from "react-router";
import type { Meetup } from "~/features/meetup/meetup";
import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./home-page.module.css";
import { MeetupTicket } from "./meetup-ticket";

const ways = [
  { to: "/about", name: "Meet the community", text: "Who we are, what we run and how to join in." },
  {
    to: "/sponsor",
    name: "Sponsor a meetup",
    text: "Back the meetups, and meet the developers who come.",
  },
  { to: "/donate", name: "Make a gift", text: "Help keep every meetup free." },
];

type HomePageProps = { meetup: Meetup | null; signedIn: boolean; playStoreUrl: string | null };

export function HomePage({ meetup, signedIn, playStoreUrl }: HomePageProps) {
  return (
    <div className="page">
      <section className={styles.hero}>
        <div className={styles.intro}>
          <h1 className={styles.title}>East Africa&rsquo;s Android and Kotlin community</h1>
          <p className={styles.lead}>
            Free monthly meetups in Nairobi, Kampala and beyond. Come to learn, stay for the people.
          </p>
          {signedIn ? (
            <ButtonLink to="/speak/talks">My talks</ButtonLink>
          ) : (
            <ButtonLink to="/sign-in">Join the community</ButtonLink>
          )}
        </div>
        <MeetupTicket meetup={meetup} playStoreUrl={playStoreUrl} />
      </section>
      <nav aria-label="Get involved">
        <ul className={styles.ways}>
          {ways.map(({ to, name, text }) => (
            <li key={to}>
              <div>
                <Link to={to}>{name}</Link>
                <p>{text}</p>
              </div>
              <Icon name="arrowForward" />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
