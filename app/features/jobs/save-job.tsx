import { useFetcher } from "react-router";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { IconButton } from "~/ui/icon-button";
import { InlineNote } from "~/ui/inline-note";
import { jobPath, type JobRow, type SaveJobResult } from "./jobs";
import styles from "./save-job.module.css";

const problemText = "Check your connection and try again.";

// In a list, where the name is only for screen readers.
export function SaveJobIcon({ job }: { job: JobRow }) {
  const fetcher = useFetcher<SaveJobResult>();
  const isBusy = fetcher.state !== "idle";
  // Fills in at once, and goes back when it couldn't be saved.
  const isSaved = isBusy ? !job.isSaved : job.isSaved;
  return (
    <>
      <fetcher.Form method="post" action={jobPath(job.id)} className={styles.icon}>
        <IconButton
          type="submit"
          name="intent"
          value={job.isSaved ? "unsave" : "save"}
          aria-pressed={isSaved}
          aria-disabled={isBusy || undefined}
          onClick={(event) => {
            if (isBusy) event.preventDefault();
          }}
        >
          <Icon name={isSaved ? "bookmarkFilled" : "bookmark"} />
          <span className="visually-hidden">Save {job.title}</span>
        </IconButton>
      </fetcher.Form>
      <div role="alert" className={styles.problem}>
        {!isBusy && fetcher.data?.problem && (
          <InlineNote tone="error" title="That didn’t work">
            {problemText}
          </InlineNote>
        )}
      </div>
    </>
  );
}

// `result` is from a page that loads again without scripts.
export function SaveJobButton({ job, result }: { job: JobRow; result?: SaveJobResult }) {
  const fetcher = useFetcher<SaveJobResult>();
  const isBusy = fetcher.state !== "idle";
  const answer = fetcher.data ?? result;
  return (
    <>
      <fetcher.Form method="post" action={jobPath(job.id)}>
        <Button
          type="submit"
          name="intent"
          value={job.isSaved ? "unsave" : "save"}
          emphasis="outlined"
          busy={isBusy}
        >
          {!isBusy && <Icon name={job.isSaved ? "bookmarkFilled" : "bookmark"} />}
          {job.isSaved ? "Saved" : "Save"}
          {job.isSaved && <span className="visually-hidden">. Press to remove</span>}
        </Button>
      </fetcher.Form>
      <div role="alert" className={styles.problem}>
        {!isBusy && answer?.problem && (
          <InlineNote tone="error" title="That didn’t work">
            {problemText}
          </InlineNote>
        )}
      </div>
    </>
  );
}
