import { useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useHasScripts } from "~/core/has-scripts";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { Button } from "~/ui/button";
import { TextField } from "~/ui/text-field";
import { SPEAKER_NAME_MAX, SPEAKERS_MAX, writeSpeaker, type PickedSpeaker } from "./agenda-answers";
import { findSpeakersPath } from "./organise";
import styles from "./speakers-field.module.css";

export type FoundSpeakers = {
  query: string;
  // Null when the search failed.
  members: { id: string; name: string; headline: string | null; photoUrl: string | null }[] | null;
};

type SpeakersFieldProps = {
  defaultValue: readonly PickedSpeaker[];
  error?: string;
  // Scripts change it without the form hearing about it.
  onChange: () => void;
};

// Members, or anyone else by name. Without scripts, the name that's typed is added on saving.
export function SpeakersField({ defaultValue, error, onChange }: SpeakersFieldProps) {
  const hasScripts = useHasScripts();
  const search = useFetcher<FoundSpeakers>();
  const [speakers, setSpeakers] = useState(defaultValue);
  const [searched, setSearched] = useState<string | null>(null);
  // A new key empties the field.
  const [added, setAdded] = useState(0);
  const field = useRef<HTMLDivElement>(null);
  const input = () => field.current?.querySelector<HTMLInputElement>('input[name="speakerName"]');

  const find = () => {
    const query = input()?.value.trim() ?? "";
    if (!query) return input()?.focus();
    setSearched(query);
    void search.load(`${findSpeakersPath}?${new URLSearchParams({ q: query })}`);
  };
  const change = (next: readonly PickedSpeaker[]) => {
    setSpeakers(next);
    onChange();
  };
  const add = (speaker: PickedSpeaker) => {
    change([...speakers, speaker]);
    setSearched(null);
    setAdded((count) => count + 1);
    // The button is gone, so the keyboard goes back to the field.
    requestAnimationFrame(() => input()?.focus());
  };
  const remove = (speaker: PickedSpeaker) => {
    change(speakers.filter((other) => other !== speaker));
    input()?.focus();
  };

  const isSearching = search.state !== "idle";
  const found = searched && !isSearching && search.data?.query === searched ? search.data : null;
  const members = found?.members?.filter(
    ({ id }) => !speakers.some(({ kind, value }) => kind === "memberId" && value === id),
  );
  return (
    <div className={styles.speakers} ref={field}>
      {speakers.length > 0 && (
        <ul className={styles.list} aria-label="Speakers">
          {speakers.map((speaker) => (
            <li key={`${speaker.kind}${speaker.value}`}>
              <input type="hidden" name="speaker" value={writeSpeaker(speaker)} />
              <Avatar initials={initialsOf(speaker.name)} photoUrl={null} />
              <span className={styles.name}>{speaker.name}</span>
              {hasScripts && (
                <Button emphasis="text" onClick={() => remove(speaker)}>
                  Remove <span className="visually-hidden">{speaker.name}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {speakers.length < SPEAKERS_MAX ? (
        <div className={styles.search}>
          <TextField
            key={added}
            name="speakerName"
            label="Add a speaker"
            autoComplete="off"
            maxLength={SPEAKER_NAME_MAX}
            hint="Search members, or type a name"
            // Enter would save the session.
            onEnter={find}
            error={error}
          />
          {hasScripts && (
            <Button emphasis="tonal" busy={isSearching} onClick={find}>
              Search
            </Button>
          )}
        </div>
      ) : (
        <p className={error ? styles.error : styles.quiet}>
          {error ?? `That’s all ${SPEAKERS_MAX} speakers.`}
        </p>
      )}
      <div role="status">
        {found && members?.length === 0 && (
          <p className={styles.quiet}>No other member has that name.</p>
        )}
        {found && !found.members && (
          <p className={styles.quiet}>Couldn’t search. Check your connection and try again.</p>
        )}
        {members && members.length > 0 && (
          <p className="visually-hidden">
            {members.length === 1 ? "1 member found" : `${members.length} members found`}
          </p>
        )}
      </div>
      {found && (
        <ul className={styles.list} aria-label="People to add">
          {members?.map(({ id, name, headline, photoUrl }) => (
            <li key={id}>
              <Avatar initials={initialsOf(name)} photoUrl={photoUrlOf(photoUrl)} />
              <span className={styles.name}>
                {name}
                {headline && <span className={styles.quiet}>{headline}</span>}
              </span>
              <Button
                emphasis="outlined"
                onClick={() => add({ kind: "memberId", value: id, name })}
              >
                Add <span className="visually-hidden">{name}</span>
              </Button>
            </li>
          ))}
          <li>
            <span className={styles.name}>
              “{found.query}”<span className={styles.quiet}>For someone who isn’t a member</span>
            </span>
            <Button
              emphasis="outlined"
              onClick={() => add({ kind: "name", value: found.query, name: found.query })}
            >
              Add this name
            </Button>
          </li>
        </ul>
      )}
    </div>
  );
}
