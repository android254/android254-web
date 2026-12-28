import { useEffect, useRef, type FormEvent } from "react";
import { Form, Link, useNavigation, useSubmit } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { editTopicsPath, profilePath } from "~/features/profile/profile";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { Chips } from "~/ui/chips";
import { Section, Sections } from "~/ui/section";
import { StatusBadge } from "~/ui/status-badge";
import { TextField } from "~/ui/text-field";
import { TwoColumns } from "~/ui/two-columns";
import {
  filters,
  isSearching,
  memberPath,
  membersPath,
  searchPath,
  topicsLabel,
  type MemberRow,
  type MemberSearch,
} from "./members";
import styles from "./members-page.module.css";

type MembersPageProps = {
  search: MemberSearch;
  // Members to meet, before a search.
  suggested: readonly MemberRow[];
  members: readonly MemberRow[];
  isFirstPage: boolean;
  nextPath: string | null;
  // Whether others can find the viewer here.
  isListed: boolean;
  hasTopics: boolean;
};

export function MembersPage(props: MembersPageProps) {
  const { search, suggested, members, isFirstPage, nextPath, isListed, hasTopics } = props;
  const isWhole = isFirstPage && !nextPath && members.length > 0;
  const path = searchPath(search);
  return (
    <TwoColumns
      side={
        <>
          <BackLink to="/">Home</BackLink>
          <header>
            <h1 className={styles.title}>Community</h1>
            <p className={styles.quiet}>
              Find people to learn from and build with.
              {!isListed && (
                <>
                  {" "}
                  Others can’t find you here. <Link to={profilePath}>Change that</Link>
                </>
              )}
            </p>
          </header>
          <SearchForm search={search} />
        </>
      }
    >
      <Sections>
        {suggested.length > 0 && (
          <Section title="People you should meet" note="Based on your topics">
            <List members={suggested} from={path} />
          </Section>
        )}
        {!hasTopics && isFirstPage && !isSearching(search) && (
          <Section
            title="People you should meet"
            action={{ to: editTopicsPath, label: "Pick topics" }}
          >
            <p className={styles.quiet}>Follow a few topics to see who shares them.</p>
          </Section>
        )}
        <Section
          title={titleOf(search, suggested.length > 0)}
          note={isWhole ? countLabel(members.length) : undefined}
          action={isSearching(search) ? { to: membersPath, label: "Clear search" } : undefined}
        >
          {members.length > 0 ? (
            <List members={members} from={path} />
          ) : (
            <p className={styles.quiet}>{emptyText(search, isFirstPage)}</p>
          )}
        </Section>
        {(!isFirstPage || nextPath) && (
          <nav className={styles.pages} aria-label="More members">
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

function titleOf({ query, filter }: MemberSearch, hasSuggestions: boolean): string {
  const label = filters.find(({ value }) => value === filter)?.label ?? "";
  if (query) return filter === "everyone" ? `“${query}”` : `“${query}” · ${label}`;
  if (filter !== "everyone") return label;
  return hasSuggestions ? "More members" : "Members";
}

const countLabel = (count: number) => `${count} ${count === 1 ? "member" : "members"}`;

function emptyText({ query, filter }: MemberSearch, isFirstPage: boolean): string {
  if (!isFirstPage) return "You’ve reached the end.";
  if (query && filter !== "everyone") return "Nobody matches yet. Try Everyone, or another word.";
  if (query) return "Nobody matches yet. Try a related skill, such as Compose or KMP.";
  if (filter !== "everyone") return "Nobody yet. Choose Everyone to see all members.";
  return "Nobody else is here yet.";
}

function SearchForm({ search }: { search: MemberSearch }) {
  const form = useRef<HTMLFormElement>(null);
  const submit = useSubmit();
  const { location } = useNavigation();
  const { query, filter } = search;
  const isBusy =
    location?.pathname === membersPath && new URLSearchParams(location.search).has("q");

  // The browser's Back button changes the search without touching the form.
  useEffect(() => {
    const fields = form.current?.elements;
    const text = fields?.namedItem("q");
    const chips = fields?.namedItem("show");
    if (text instanceof HTMLInputElement) text.value = query;
    if (chips instanceof RadioNodeList) chips.value = filter;
  }, [query, filter]);

  const change = (event: FormEvent<HTMLFormElement>) => {
    if ((event.target as HTMLInputElement).name === "show") void submit(event.currentTarget);
  };

  return (
    <Form
      ref={form}
      role="search"
      action={membersPath}
      className={styles.search}
      preventScrollReset
      onChange={change}
    >
      <div className={styles.field}>
        <TextField
          name="q"
          label="Name, role or topic"
          placeholder="Such as Compose"
          defaultValue={query}
          autoComplete="off"
        />
        <Button type="submit" emphasis="tonal" busy={isBusy}>
          Search
        </Button>
      </div>
      <Chips
        label="Show"
        hideLabel
        name="show"
        pickOne
        options={filters}
        defaultValues={[filter]}
      />
    </Form>
  );
}

function List({ members, from }: { members: readonly MemberRow[]; from: string }) {
  return (
    <ul className={styles.list}>
      {members.map(({ id, name, avatarUrl, about, tags, ...topics }) => (
        <li key={id}>
          <Avatar initials={initialsOf(name)} photoUrl={photoUrlOf(avatarUrl)} size="large" />
          <div className={styles.member}>
            <Link to={memberPath(id)} state={{ from }}>
              {name}
            </Link>
            {about && <p className={styles.note}>{about}</p>}
            {topicsLabel(topics) && <p className={styles.note}>{topicsLabel(topics)}</p>}
          </div>
          {tags.length > 0 && (
            <ul className={styles.tags}>
              {tags.map((tag) => (
                <li key={tag.id}>
                  <StatusBadge label={tag.label} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
