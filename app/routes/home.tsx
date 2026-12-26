import { Link } from "react-router";
import { pageMeta } from "~/lib/meta";

export function meta() {
  return pageMeta(
    "Android254",
    "East Africa's Android and Kotlin community. Free monthly meetups in Nairobi, Kampala and beyond.",
  );
}

export default function Home() {
  return (
    <section className="hero">
      <div className="page hero-content">
        <p className="overline">Android · Kotlin · Kenya</p>
        <h1 className="display">East Africa&rsquo;s Android and Kotlin community</h1>
        <p className="lead">
          Free monthly meetups in Nairobi, Kampala and beyond. Come to learn, stay for the people.
        </p>
        <div className="actions">
          <Link className="button button-filled" to="/about">
            About us
          </Link>
          <Link className="button button-outlined" to="/speak">
            Speak at a meetup
          </Link>
        </div>
      </div>
    </section>
  );
}
