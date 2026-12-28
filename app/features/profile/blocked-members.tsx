import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { Section } from "~/ui/section";
import type { SaveResult } from "./autosave-section";
import styles from "./blocked-members.module.css";
import { settingsPath, type BlockedMember } from "./settings";

type BlockedMembersProps = {
  // Null when they couldn't be loaded.
  blocked: readonly BlockedMember[] | null;
  // From a page that loads again without scripts.
  result?: SaveResult;
};

export function BlockedMembers({ blocked, result }: BlockedMembersProps) {
  // Someone who was unblocked stays until the member leaves the page, to say so.
  const [shown, setShown] = useState(blocked ?? []);
  const added = (blocked ?? []).filter(({ id }) => !shown.some((member) => member.id === id));
  if (added.length > 0) setShown([...added, ...shown]);
  return (
    <Section title="Blocked members">
      {!blocked && shown.length === 0 && (
        <InlineNote tone="error" title="Couldn’t load the members you blocked">
          Try again later.
        </InlineNote>
      )}
      {blocked && shown.length === 0 && (
        <p className={styles.quiet}>Nobody. You can block someone from their profile.</p>
      )}
      <ul className={styles.list}>
        {shown.map((member) => (
          <Blocked
            key={member.id}
            member={member}
            isBlocked={!blocked || blocked.some(({ id }) => id === member.id)}
          />
        ))}
      </ul>
      <div role="alert">{result?.problem && <Failed />}</div>
    </Section>
  );
}

function Blocked({ member, isBlocked }: { member: BlockedMember; isBlocked: boolean }) {
  const fetcher = useFetcher<SaveResult>();
  const status = useRef<HTMLParagraphElement>(null);
  const isBusy = fetcher.state !== "idle";
  const { id, displayName: name, avatarUrl } = member;

  // The button that was pressed is gone, so the keyboard and screen readers go to the answer.
  useEffect(() => {
    if (!isBlocked) status.current?.focus();
  }, [isBlocked]);

  return (
    <li>
      <Avatar initials={initialsOf(name)} photoUrl={photoUrlOf(avatarUrl)} size="large" />
      <p className={styles.name}>{name}</p>
      {isBlocked ? (
        <fetcher.Form method="post" action={settingsPath}>
          <input type="hidden" name="group" value="blocked" />
          <Button type="submit" name="memberId" value={id} emphasis="text" busy={isBusy}>
            Unblock
            <span className="visually-hidden"> {name}</span>
          </Button>
        </fetcher.Form>
      ) : (
        <p ref={status} tabIndex={-1} className={styles.answer}>
          Unblocked
          <span className="visually-hidden"> {name}</span>
        </p>
      )}
      <div role="alert" className={styles.problem}>
        {!isBusy && fetcher.data?.problem && <Failed />}
      </div>
    </li>
  );
}

const Failed = () => (
  <InlineNote tone="error" title="Couldn’t unblock them">
    Check your connection and try again.
  </InlineNote>
);
