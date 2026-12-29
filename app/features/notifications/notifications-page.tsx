import { useEffect, useRef, type MouseEvent } from "react";
import { Form, Link, useNavigation } from "react-router";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { IconTile } from "~/ui/icon-tile";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { TwoColumns } from "~/ui/two-columns";
import { notificationsPath, type NotificationGroup, type NotificationRow } from "./notifications";
import styles from "./notifications-page.module.css";

type NotificationsPageProps = {
  groups: readonly NotificationGroup[];
  // On every page of the list, not only this one.
  unreadCount: number;
  // This page of the list, to come back to.
  path: string;
  isFirstPage: boolean;
  olderPath: string | null;
  failed: boolean;
};

export function NotificationsPage({
  groups,
  unreadCount,
  path,
  isFirstPage,
  olderPath,
  failed,
}: NotificationsPageProps) {
  const list = useRef<HTMLDivElement>(null);
  const sending = useNavigation().formData;
  const unreadHere = groups.flatMap(({ rows }) => rows).filter(({ isRead }) => !isRead).length;

  // The button that was pressed is gone, so the keyboard goes back to the list.
  const unreadBefore = useRef(unreadHere);
  useEffect(() => {
    const wasMarked = unreadHere < unreadBefore.current;
    unreadBefore.current = unreadHere;
    if (wasMarked && document.activeElement === document.body) {
      list.current?.focus({ preventScroll: true });
    }
  }, [unreadHere]);

  const markAll = (unreadHere > 0 || unreadCount > 0) && (
    <Form className={styles.markAll} method="post" action={notificationsPath} preventScrollReset>
      <input type="hidden" name="to" value={path} />
      <Button
        type="submit"
        name="intent"
        value="all"
        emphasis="text"
        busy={sending?.get("intent") === "all"}
      >
        Mark all as read
      </Button>
    </Form>
  );

  return (
    <TwoColumns
      side={
        <>
          <BackLink to="/">Home</BackLink>
          <header>
            <h1 className={styles.title}>Notifications</h1>
            <p className={styles.quiet}>
              The same ones as in the app.{" "}
              <Link to="/profile/settings">Choose what your phone gets</Link>
            </p>
          </header>
        </>
      }
    >
      <div ref={list} className={styles.content} tabIndex={-1} aria-label="Your notifications">
        <Sections>
          <div role="alert" className={styles.problem}>
            {failed && !sending && (
              <InlineNote tone="error" title="Couldn’t mark as read">
                Check your connection and try again.
              </InlineNote>
            )}
          </div>
          {groups.length === 0 && (
            <Section title={isFirstPage ? "You’re all caught up" : "Nothing older"}>
              <p className={styles.quiet}>
                {isFirstPage
                  ? "Reminders and changes to your events show up here."
                  : "You’ve reached the end."}
              </p>
              {isFirstPage && (
                <div className={styles.empty}>
                  <ButtonLink to="/events" emphasis="tonal">
                    See all events
                  </ButtonLink>
                </div>
              )}
            </Section>
          )}
          {groups.map(({ title, rows }, index) => (
            <Section key={title} title={title} control={index === 0 && markAll}>
              <ul className={styles.list}>
                {rows.map((row) => (
                  <Row key={row.id} row={row} path={path} isBusy={sending?.get("id") === row.id} />
                ))}
              </ul>
            </Section>
          ))}
          {(!isFirstPage || olderPath) && (
            <nav className={styles.pages} aria-label="More notifications">
              {!isFirstPage && (
                <ButtonLink to={notificationsPath} emphasis="outlined">
                  Newest
                </ButtonLink>
              )}
              {olderPath && (
                <ButtonLink to={olderPath} emphasis="outlined">
                  Older
                </ButtonLink>
              )}
            </nav>
          )}
        </Sections>
      </div>
    </TwoColumns>
  );
}

type RowProps = { row: NotificationRow; path: string; isBusy: boolean };

function Row({ row, path, isBusy }: RowProps) {
  const { id, title, isRead, to } = row;
  const ignoreRepeats = (event: MouseEvent) => {
    if (isBusy) event.preventDefault();
  };
  return (
    <li className={isRead ? undefined : styles.unread}>
      <IconTile icon={row.icon} size="small" tone={isRead ? "neutral" : "primary"} />
      <div className={styles.text}>
        <p className={styles.meta}>
          <span>{row.category}</span>
          {isBusy && to ? (
            <span role="status">Opening…</span>
          ) : (
            <time dateTime={row.createdAt}>{row.age}</time>
          )}
        </p>
        <h3 className={styles.name}>
          {!isRead && <span className="visually-hidden">New: </span>}
          {!to && title}
          {to && isRead && <Link to={to}>{title}</Link>}
          {to && !isRead && (
            // Marks it as read on the way, also without JavaScript.
            <Form method="post" action={notificationsPath}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="to" value={to} />
              <button type="submit" aria-disabled={isBusy || undefined} onClick={ignoreRepeats}>
                {title}
              </button>
            </Form>
          )}
        </h3>
        <p className={styles.quiet}>{row.body}</p>
        {row.isOnlyInApp && <p className={styles.quiet}>Open the Android254 app to see it.</p>}
        {!to && !isRead && (
          <Form method="post" action={notificationsPath} preventScrollReset className={styles.mark}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="to" value={path} />
            <Button type="submit" emphasis="text" busy={isBusy}>
              Mark as read
            </Button>
          </Form>
        )}
      </div>
    </li>
  );
}
