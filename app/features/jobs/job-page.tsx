import { initialsOf } from "~/core/viewer";
import type { SaveResult } from "~/features/saving/save-icon";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { ButtonLink } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TwoColumns } from "~/ui/two-columns";
import styles from "./job-page.module.css";
import type { JobDetails } from "./jobs";
import { SaveJobButton } from "./save-job";

type JobPageProps = {
  job: JobDetails;
  // The page it was opened from.
  back: string;
  // From a page that loads again without scripts.
  result?: SaveResult;
};

export function JobPage({ job, back, result }: JobPageProps) {
  const { title, company, isClosed, isFeatured, apply } = job;
  const facts = [
    ["Where", job.location],
    ["Type", job.kind],
    ["Level", job.level],
    ["Pay", job.pay],
    [isClosed ? "Closed" : "Closes", job.closes],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={back}>Jobs</BackLink>
          <Avatar initials={initialsOf(company)} photoUrl={null} size="extraLarge" />
          <header>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.quiet}>
              {company} · {job.posted}
            </p>
          </header>
          {isFeatured && <StatusBadge label="Featured sponsor" tone="primary" />}
          <dl className={styles.facts}>
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.actions}>
            {!isClosed && apply && <ButtonLink to={apply.url}>Apply</ButtonLink>}
            <SaveJobButton job={job} result={result} />
          </div>
          {!isClosed && apply && <p className={styles.host}>Opens {apply.host}</p>}
        </>
      }
    >
      <Sections>
        {isClosed && (
          <div className={styles.closed}>
            <InlineNote title="Applications closed">
              {company} isn’t taking applications for this job any more.
            </InlineNote>
            <ButtonLink to={job.similarPath} emphasis="tonal">
              See similar jobs
            </ButtonLink>
          </div>
        )}
        <Section title="About the job">
          <p className={styles.text}>{job.description}</p>
        </Section>
        {job.responsibilities.length > 0 && (
          <Section title="What you’ll do">
            <ul className={styles.duties}>
              {job.responsibilities.map(({ title: duty, detail }) => (
                <li key={duty}>
                  <h3>{duty}</h3>
                  {detail && <p className={styles.quiet}>{detail}</p>}
                </li>
              ))}
            </ul>
          </Section>
        )}
        {job.topics.length > 0 && (
          <Section title="Topics">
            <ul className={styles.topics}>
              {job.topics.map((name) => (
                <li key={name}>
                  <StatusBadge label={name} />
                </li>
              ))}
            </ul>
          </Section>
        )}
        {job.companyAbout && (
          <Section title={`About ${company}`}>
            <p className={styles.text}>{job.companyAbout}</p>
          </Section>
        )}
      </Sections>
    </TwoColumns>
  );
}
