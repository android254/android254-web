import { pageMeta } from "~/core/meta";
import { ButtonLink } from "~/ui/button";
import styles from "./home.module.css";

export function meta() {
  return pageMeta(
    "Android254",
    "East Africa's Android and Kotlin community. Free monthly meetups in Nairobi, Kampala and beyond.",
  );
}

export default function Home() {
  return (
    <section className={styles.hero}>
      <div className={`page ${styles.content}`}>
        <p className="overline">Android · Kotlin · Kenya</p>
        <h1 className="display">East Africa&rsquo;s Android and Kotlin community</h1>
        <p className="lead">
          Free monthly meetups in Nairobi, Kampala and beyond. Come to learn, stay for the people.
        </p>
        <div className={styles.actions}>
          <ButtonLink to="/about">About us</ButtonLink>
          <ButtonLink to="/speak" emphasis="outlined">
            Speak at a meetup
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
