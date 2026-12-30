import type { ReactNode } from "react";
import { useFetcher } from "react-router";
import { Icon } from "~/ui/icon";
import { IconButton } from "~/ui/icon-button";
import { InlineNote } from "~/ui/inline-note";
import styles from "./save-icon.module.css";

export type SaveResult = { done?: true; problem?: "failed" };

type SaveIconProps = {
  action: string;
  // What it saves, for screen readers.
  title: string;
  isSaved: boolean;
  // Whether it failed on a page that loads again without scripts.
  hasFailed?: boolean;
  // Anything else to send, as hidden inputs.
  children?: ReactNode;
};

// A bookmark that fills in at once, and goes back when it couldn't be saved.
export function SaveIcon({ action, title, isSaved, hasFailed, children }: SaveIconProps) {
  const fetcher = useFetcher<SaveResult>();
  const isBusy = fetcher.state !== "idle";
  const isShownSaved = isBusy ? !isSaved : isSaved;
  const isProblem = fetcher.data ? fetcher.data.problem : hasFailed;
  return (
    <>
      <fetcher.Form method="post" action={action} className={styles.icon}>
        {children}
        <IconButton
          type="submit"
          name="intent"
          value={isSaved ? "unsave" : "save"}
          aria-pressed={isShownSaved}
          aria-disabled={isBusy || undefined}
          onClick={(event) => {
            if (isBusy) event.preventDefault();
          }}
        >
          <Icon name={isShownSaved ? "bookmarkFilled" : "bookmark"} />
          <span className="visually-hidden">Save {title}</span>
        </IconButton>
      </fetcher.Form>
      <div role="alert" className={styles.problem}>
        {!isBusy && isProblem && (
          <InlineNote tone="error" title="That didn’t work">
            Check your connection and try again.
          </InlineNote>
        )}
      </div>
    </>
  );
}
