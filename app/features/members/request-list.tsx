import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { firstNameOf, initialsOf, photoUrlOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { connectionsPath, problemTexts, type MemberResult, type RequestRow } from "./connections";
import { memberPath, topicsLabel } from "./members";
import styles from "./request-list.module.css";

// Answered requests stay until the member leaves the page, so an ignored one can be undone.
export function RequestList({ requests }: { requests: readonly RequestRow[] }) {
  const [shown, setShown] = useState(requests);
  const added = requests.filter(({ id }) => !shown.some((request) => request.id === id));
  if (added.length > 0) setShown([...added, ...shown]);
  return (
    <ul className={styles.list}>
      {shown.map((request) => (
        <Request
          key={request.id}
          request={requests.find(({ id }) => id === request.id) ?? request}
          isWaiting={requests.some(({ id }) => id === request.id)}
        />
      ))}
    </ul>
  );
}

function Request({ request, isWaiting }: { request: RequestRow; isWaiting: boolean }) {
  const fetcher = useFetcher<MemberResult>();
  const status = useRef<HTMLParagraphElement>(null);
  const { id, name, avatarUrl, about, note, sentAt, age } = request;
  const firstName = firstNameOf(name);
  const isBusy = fetcher.state !== "idle";
  const sending = isBusy ? fetcher.formData?.get("intent") : undefined;
  const answer = fetcher.data;
  const isAnswered = !isWaiting && !isBusy && answer !== undefined;

  // The button that was pressed is gone, so the keyboard and screen readers go to the answer.
  useEffect(() => {
    if (isAnswered) status.current?.focus();
  }, [isAnswered]);

  // Withdrawn in the meantime.
  if (!isWaiting && !answer) return null;

  const button = (intent: "accept" | "ignore" | "restore", label: string, isMain = false) => (
    <Button
      type="submit"
      name="intent"
      value={intent}
      emphasis={isMain ? "tonal" : "text"}
      busy={sending === intent}
      disabled={isBusy && sending !== intent}
    >
      {label}
      <span className="visually-hidden"> {name}</span>
    </Button>
  );
  const topics = topicsLabel(request);
  return (
    <li>
      <Avatar initials={initialsOf(name)} photoUrl={photoUrlOf(avatarUrl)} size="large" />
      <div className={styles.request}>
        <p className={styles.heading}>
          <Link to={memberPath(id)} state={{ from: connectionsPath }}>
            {name}
          </Link>
          <time className={styles.quiet} dateTime={sentAt}>
            {age}
          </time>
        </p>
        {about && <p className={styles.quiet}>{about}</p>}
        {topics && <p className={styles.quiet}>{topics}</p>}
        {isWaiting && note && <blockquote className={styles.note}>{note}</blockquote>}
        {!isWaiting && answer && (
          <p ref={status} tabIndex={-1} className={styles.answer}>
            {answer.problem && problemTexts[answer.problem]}
            {answer.intent === "accept" && answer.done && `You and ${firstName} are now connected.`}
            {answer.intent === "ignore" && answer.done && `You ignored ${firstName}’s request.`}
          </p>
        )}
        <fetcher.Form method="post" action={memberPath(id)} className={styles.buttons}>
          {isWaiting && (
            <>
              {button("accept", "Accept", true)}
              {button("ignore", "Ignore")}
            </>
          )}
          {!isWaiting && answer?.intent === "ignore" && answer.done && button("restore", "Undo")}
        </fetcher.Form>
        <div role="alert">
          {isWaiting && !isBusy && answer?.problem && (
            <InlineNote tone="error" title="That didn’t work">
              {problemTexts[answer.problem]}
            </InlineNote>
          )}
        </div>
      </div>
    </li>
  );
}
