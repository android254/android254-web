import { Link } from "react-router";
import { footerGroups } from "~/lib/navigation";
import { Brand } from "./brand";
import { AndroidApp, IosApp } from "./get-app";

export function Footer({ playStoreUrl, year }: { playStoreUrl: string | null; year: number }) {
  return (
    <footer className="footer">
      <div className="page">
        <div className="footer-top">
          <div className="footer-about">
            <Brand className="brand-full" />
            <p>
              East Africa&rsquo;s Android and Kotlin community. Free monthly meetups in Nairobi,
              Kampala and beyond.
            </p>
            <div className="footer-apps">
              <AndroidApp playStoreUrl={playStoreUrl} emphasis="outlined" />
              <IosApp />
            </div>
          </div>
          <div className="footer-groups">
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
        <p className="footer-legal">© {year} Android254. Run by volunteers.</p>
      </div>
    </footer>
  );
}
