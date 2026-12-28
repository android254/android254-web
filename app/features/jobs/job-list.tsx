import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { initialsOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./job-list.module.css";
import { jobPath, type JobRow } from "./jobs";
import { SaveJobIcon } from "./save-job";

type JobListProps = {
  jobs: readonly JobRow[];
  // The page it's on, to come back to.
  from: string;
};

export function JobList({ jobs, from }: JobListProps) {
  const list = useRef<HTMLDivElement>(null);
  const count = useRef(jobs.length);

  // A job that's no longer saved leaves the saved ones, with the button that was pressed.
  useEffect(() => {
    if (jobs.length < count.current && document.activeElement === document.body) {
      list.current?.focus();
    }
    count.current = jobs.length;
  }, [jobs.length]);

  return (
    <div ref={list} tabIndex={-1} className={styles.jobs}>
      {jobs.length > 0 && (
        <ul className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id}>
              <Avatar initials={initialsOf(job.company)} photoUrl={null} size="large" />
              <div className={styles.job}>
                <h3>
                  <Link to={jobPath(job.id)} state={{ from }}>
                    {job.title}
                  </Link>
                </h3>
                <p>
                  {job.company} · {job.location}
                </p>
                <p>{job.kind}</p>
                {job.pay && <p>{job.pay}</p>}
                <p>{job.posted}</p>
                {(job.isFeatured || job.isClosed) && (
                  <div className={styles.badges}>
                    {job.isClosed && <StatusBadge label="Applications closed" />}
                    {job.isFeatured && <StatusBadge label="Featured sponsor" tone="primary" />}
                  </div>
                )}
              </div>
              <SaveJobIcon job={job} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
