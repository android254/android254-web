import { Link } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./member-list.module.css";
import { memberPath, topicsLabel, type MemberRow } from "./members";

type MemberListProps = {
  members: readonly MemberRow[];
  // The page it's on, to come back to.
  from: string;
};

export function MemberList({ members, from }: MemberListProps) {
  return (
    <ul className={styles.list}>
      {members.map(({ id, name, avatarUrl, about, tags, ...topics }) => (
        <li key={id}>
          <Avatar initials={initialsOf(name)} photoUrl={photoUrlOf(avatarUrl)} size="large" />
          <div className={styles.member}>
            <Link to={memberPath(id)} state={{ from }}>
              {name}
            </Link>
            {about && <p className={styles.note}>{about}</p>}
            {topicsLabel(topics) && <p className={styles.note}>{topicsLabel(topics)}</p>}
          </div>
          {tags.length > 0 && (
            <ul className={styles.tags}>
              {tags.map((tag) => (
                <li key={tag.id}>
                  <StatusBadge label={tag.label} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
