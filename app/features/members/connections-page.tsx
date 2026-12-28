import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { TwoColumns } from "~/ui/two-columns";
import { connectionsPath, type RequestRow } from "./connections";
import { MemberList } from "./member-list";
import { membersPath, type MemberRow } from "./members";
import styles from "./members-page.module.css";
import { RequestList } from "./request-list";

type ConnectionsPageProps = {
  // Null when they couldn't be loaded.
  requests: { received: readonly RequestRow[]; sentCount: number } | null;
  connections: readonly MemberRow[];
  isFirstPage: boolean;
  nextPath: string | null;
};

export function ConnectionsPage(props: ConnectionsPageProps) {
  const { requests, connections, isFirstPage, nextPath } = props;
  const waiting = requests?.received.length ?? 0;
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={membersPath}>Community</BackLink>
          <header>
            <h1 className={styles.title}>Connections</h1>
            <p className={styles.quiet}>The same ones as in the app.</p>
          </header>
        </>
      }
    >
      <Sections>
        {isFirstPage && (
          <Section title="Requests" note={waiting > 0 ? `${waiting} waiting` : undefined}>
            {requests ? (
              <>
                {waiting === 0 && (
                  <p className={styles.quiet}>Nobody is waiting for your answer.</p>
                )}
                <RequestList requests={requests.received} />
                {waiting > 0 && (
                  <p className={styles.quiet}>Ignoring is private: they won’t be told.</p>
                )}
                {requests.sentCount > 0 && (
                  <p className={styles.quiet}>
                    {requests.sentCount === 1
                      ? "You’ve sent 1 request that isn’t accepted yet."
                      : `You’ve sent ${requests.sentCount} requests that aren’t accepted yet.`}
                  </p>
                )}
              </>
            ) : (
              <InlineNote tone="error" title="Couldn’t load your requests">
                Try again later.
              </InlineNote>
            )}
          </Section>
        )}
        <Section title="Your connections">
          {connections.length > 0 ? (
            <MemberList members={connections} from={connectionsPath} />
          ) : (
            <>
              <p className={styles.quiet}>
                {isFirstPage
                  ? "Nobody yet. Connect with someone from their profile."
                  : "You’ve reached the end."}
              </p>
              {isFirstPage && (
                <div className={styles.empty}>
                  <ButtonLink to={membersPath} emphasis="tonal">
                    Find members
                  </ButtonLink>
                </div>
              )}
            </>
          )}
        </Section>
        {(!isFirstPage || nextPath) && (
          <nav className={styles.pages} aria-label="More connections">
            {!isFirstPage && (
              <ButtonLink to={connectionsPath} emphasis="outlined">
                First page
              </ButtonLink>
            )}
            {nextPath && (
              <ButtonLink to={nextPath} emphasis="outlined">
                Next page
              </ButtonLink>
            )}
          </nav>
        )}
      </Sections>
    </TwoColumns>
  );
}
