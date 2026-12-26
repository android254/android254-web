import { Link } from "react-router";
import { Brand } from "~/ui/brand";
import styles from "./footer.module.css";
import { AndroidApp, IosApp } from "./get-app";
import { footerGroups } from "./navigation";

export function Footer({ playStoreUrl, year }: { playStoreUrl: string | null; year: number }) {
  return (
    <footer className={styles.footer}>
      <div className="page">
        <div className={styles.top}>
          <div className={styles.about}>
            <Brand />
            <p>
              East Africa&rsquo;s Android and Kotlin community. Free monthly meetups in Nairobi,
              Kampala and beyond.
            </p>
            <div className={styles.apps}>
              <AndroidApp playStoreUrl={playStoreUrl} emphasis="outlined" />
              <IosApp />
            </div>
          </div>
          <div className={styles.groups}>
            {footerGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="overline">{group.title}</p>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <p className={styles.legal}>© {year} Android254. Run by volunteers.</p>
      </div>
    </footer>
  );
}
