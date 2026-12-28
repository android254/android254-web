import { Icon, type IconName } from "~/ui/icon";
import type { ProfileLink } from "./profile";
import styles from "./profile-link-list.module.css";
import { linkText } from "./profile-links";

const linkIcons: Record<ProfileLink["type"], { icon: IconName; label: string }> = {
  GITHUB: { icon: "github", label: "GitHub" },
  LINKEDIN: { icon: "work", label: "LinkedIn" },
  X: { icon: "link", label: "X" },
  WEBSITE: { icon: "link", label: "Website" },
  OTHER: { icon: "link", label: "Link" },
};

export function ProfileLinks({ links }: { links: readonly ProfileLink[] }) {
  const order = Object.keys(linkIcons);
  const safe = links
    .filter(({ url }) => /^https?:\/\//i.test(url))
    .sort((one, other) => order.indexOf(one.type) - order.indexOf(other.type));
  if (safe.length === 0) return null;
  return (
    <ul className={styles.links} aria-label="Links">
      {safe.map((link) => (
        <li key={link.type + link.url}>
          <a href={link.url} target="_blank" rel="noreferrer">
            <Icon name={linkIcons[link.type].icon} />
            <span>
              <span className="visually-hidden">{linkIcons[link.type].label}: </span>
              {linkText(link)}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
