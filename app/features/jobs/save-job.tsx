import { useFetcher } from "react-router";
import { SaveIcon, type SaveResult } from "~/features/saving/save-icon";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { jobPath, type JobRow } from "./jobs";
import styles from "./save-job.module.css";

// In a list, where the name is only for screen readers.
export const SaveJobIcon = ({ job }: { job: JobRow }) => (
  <SaveIcon action={jobPath(job.id)} title={job.title} isSaved={job.isSaved} />
);

// `result` is from a page that loads again without scripts.
export function SaveJobButton({ job, result }: { job: JobRow; result?: SaveResult }) {
  const fetcher = useFetcher<SaveResult>();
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
            Check your connection and try again.
          </InlineNote>
        )}
      </div>
    </>
  );
}
