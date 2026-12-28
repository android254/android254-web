import { useEffect, useRef, type FormEvent } from "react";
import { Form, useNavigation, useSubmit } from "react-router";
import { CommunityHeader } from "~/features/members/community-header";
import type { Topic } from "~/features/topics/topics";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { Chips } from "~/ui/chips";
import { Section, Sections } from "~/ui/section";
import { SelectField } from "~/ui/select-field";
import { TextField } from "~/ui/text-field";
import { TwoColumns } from "~/ui/two-columns";
import { JobList } from "./job-list";
import {
  employmentTypes,
  isSearching,
  jobsPath,
  MY_TOPICS,
  searchPath,
  workModes,
  type JobRow,
  type JobSearch,
} from "./jobs";
import styles from "./jobs-page.module.css";

type JobsPageProps = {
  search: JobSearch;
  jobs: readonly JobRow[];
  // On every page.
  totalCount: number;
  isFirstPage: boolean;
  nextPath: string | null;
  topics: readonly Topic[];
  // Null for a visitor.
  member: { followsTopics: boolean; requestCount: number } | null;
};

export function JobsPage(props: JobsPageProps) {
  const { search, jobs, totalCount, isFirstPage, nextPath, topics, member } = props;
  const path = searchPath(search);
  const isNarrowed = isSearching(search) || search.savedOnly;
  return (
    <TwoColumns
      side={
        <>
          {member ? (
            <CommunityHeader current="jobs" requestCount={member.requestCount} />
          ) : (
            <>
              <BackLink to="/">Home</BackLink>
              <h1 className={styles.title}>Jobs</h1>
            </>
          )}
          <SearchForm search={search} topics={topics} member={member} />
        </>
      }
    >
      <Sections>
        <Section
          title={titleOf(search)}
          note={totalCount > 0 ? `${totalCount} ${totalCount === 1 ? "job" : "jobs"}` : undefined}
          action={isNarrowed ? { to: jobsPath, label: "Show all" } : undefined}
        >
          {jobs.length === 0 && <p className={styles.quiet}>{emptyText(search, isFirstPage)}</p>}
          <JobList jobs={jobs} from={path} />
        </Section>
        {(!isFirstPage || nextPath) && (
          <nav className={styles.pages} aria-label="More jobs">
            {!isFirstPage && (
              <ButtonLink to={path} emphasis="outlined">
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

function titleOf(search: JobSearch): string {
  if (search.savedOnly) return "Saved jobs";
  if (search.query) return `“${search.query}”`;
  return isSearching(search) ? "Jobs that match" : "All jobs";
}

function emptyText(search: JobSearch, isFirstPage: boolean): string {
  if (!isFirstPage) return "You’ve reached the end.";
  if (search.savedOnly) {
    return isSearching(search)
      ? "None of your saved jobs match."
      : "Nothing saved yet. Press the bookmark on a job to keep it here.";
  }
  if (search.query) return "Nothing matches yet. Try another title or company.";
  if (isSearching(search)) return "Nothing matches yet. Try fewer filters.";
  return "No jobs right now. New ones show up here.";
}

type SearchFormProps = Pick<JobsPageProps, "search" | "topics" | "member">;

function SearchForm({ search, topics, member }: SearchFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const submit = useSubmit();
  const { location } = useNavigation();
  const { query, where, type, topic, savedOnly } = search;
  const isBusy = location?.pathname === jobsPath && new URLSearchParams(location.search).has("q");

  // The browser's Back button changes the search without touching the form.
  useEffect(() => {
    const values: Record<string, string> = { q: query, where, type, topic };
    for (const field of form.current?.elements ?? []) {
      if (field instanceof HTMLInputElement && field.name === "saved") field.checked = savedOnly;
      else if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
        field.value = values[field.name] ?? field.value;
      }
    }
  }, [query, where, type, topic, savedOnly]);

  const change = (event: FormEvent<HTMLFormElement>) => {
    if ((event.target as HTMLInputElement).name !== "q") void submit(event.currentTarget);
  };

  return (
    <Form
      ref={form}
      role="search"
      action={jobsPath}
      className={styles.search}
      preventScrollReset
      onChange={change}
    >
      <div className={styles.field}>
        <TextField
          name="q"
          label="Title or company"
          placeholder="Such as Android"
          defaultValue={query}
          autoComplete="off"
        />
        <Button type="submit" emphasis="tonal" busy={isBusy}>
          Search
        </Button>
      </div>
      <div className={styles.filters}>
        <SelectField
          name="where"
          label="Where"
          defaultValue={where}
          options={[{ value: "", label: "Anywhere" }, ...workModes]}
        />
        <SelectField
          name="type"
          label="Type"
          defaultValue={type}
          options={[{ value: "", label: "Any type" }, ...employmentTypes]}
        />
        <SelectField
          name="topic"
          label="Topic"
          defaultValue={topic}
          options={[
            { value: "", label: "Any topic" },
            ...(member?.followsTopics ? [{ value: MY_TOPICS, label: "Your topics" }] : []),
            ...topics.map(({ id, name }) => ({ value: id, label: name })),
          ]}
        />
        {member && (
          <Chips
            label="Saved"
            hideLabel
            name="saved"
            options={[{ value: "1", label: "Saved" }]}
            defaultValues={savedOnly ? ["1"] : []}
          />
        )}
      </div>
    </Form>
  );
}
