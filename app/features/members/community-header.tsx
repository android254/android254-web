import { Link } from "react-router";
import { BackLink } from "~/ui/back-link";
import { connectionsPath } from "./connections";
import { membersPath } from "./members";
import styles from "./community-header.module.css";

type CommunityHeaderProps = {
  current: "people" | "connections" | "jobs";
  // Members waiting for the viewer's answer.
  requestCount: number;
};

// The jobs feature owns its page, and this only links to it.
const tabs = [
  { id: "people", to: membersPath, label: "People" },
  { id: "connections", to: connectionsPath, label: "Connections" },
  { id: "jobs", to: "/jobs", label: "Jobs" },
] as const;

export function CommunityHeader({ current, requestCount }: CommunityHeaderProps) {
  return (
    <>
      <BackLink to="/">Home</BackLink>
      <h1 className={styles.title}>Community</h1>
      <nav className={styles.tabs} aria-label="Community">
        <ul>
          {tabs.map(({ id, to, label }) => (
            <li key={id}>
              <Link to={to} aria-current={id === current ? "page" : undefined}>
                {`${label} `}
                {id === "connections" && requestCount > 0 && (
                  <span className={styles.count}>
                    {requestCount}
                    <span className="visually-hidden">
                      {requestCount === 1 ? " request" : " requests"}
                    </span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
