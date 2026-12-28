import { useState, type MouseEvent } from "react";
import { TOPIC_NAME_MAX, type Topic, type TopicCategory } from "~/features/topics/topics";
import { Button } from "~/ui/button";
import { Chips } from "~/ui/chips";
import { Icon } from "~/ui/icon";
import { TextField } from "~/ui/text-field";
import { editTopicsPath } from "./profile";
import type { Problem } from "./problems";
import { ProfileForm } from "./profile-form";
import styles from "./profile-form.module.css";
import { addTopic, isTopicsChanged, newTopicsIn, readTopics } from "./topic-answers";

export type EditTopicsResult = {
  // What was ticked, for a page that loads again without scripts.
  picked?: string[];
  errors?: { newTopic?: string };
  problem?: Problem;
};

type EditTopicsProps = {
  topics: readonly Topic[];
  picked: readonly string[];
  result?: EditTopicsResult;
};

const groups: { category: TopicCategory; label: string }[] = [
  { category: "STACK", label: "Core Android & Kotlin" },
  { category: "ARCHITECTURE", label: "Architecture & systems" },
  { category: "EMERGING", label: "Advanced & emerging" },
];

export function EditTopics({ topics, picked: saved, result }: EditTopicsProps) {
  const [added, setAdded] = useState<readonly Topic[]>([]);
  const [typed, setTyped] = useState<{ error?: string; count: number }>({ count: 0 });
  const picked = result?.picked ?? saved;
  const own = unique([
    ...topics.filter(({ isCustom }) => isCustom),
    ...newTopicsIn(picked),
    ...added,
  ]);
  const shared = topics.filter(({ isCustom }) => !isCustom);
  const categories = groups.map(({ category }) => category as string);
  const others = shared.filter(({ category }) => !categories.includes(category ?? ""));

  // Without scripts, the button asks the server to add it.
  const add = (event: MouseEvent) => {
    event.preventDefault();
    const form = (event.target as HTMLElement).closest("form");
    if (!form) return;
    const answers = new FormData(form);
    const outcome = addTopic(String(answers.get("newTopic") ?? ""), readTopics(answers), [
      ...shared,
      ...own,
    ]);
    if ("error" in outcome) {
      setTyped({ ...typed, error: outcome.error });
      form.querySelector<HTMLElement>("[name=newTopic]")?.focus();
      return;
    }
    const { topic } = outcome;
    const chips = [...form.querySelectorAll<HTMLInputElement>("[name=topic]")];
    const chip = chips.find(({ value }) => value === topic.id);
    if (chip) chip.checked = true;
    else setAdded([...added, topic]);
    // A new key empties the field for the next one.
    setTyped({ count: typed.count + 1 });
  };

  const chipsOf = (label: string, options: readonly Topic[]) =>
    options.length > 0 && (
      <Chips
        key={label}
        label={label}
        name="topic"
        options={options.map(({ id, name }) => ({ value: id, label: name }))}
        defaultValues={[...picked, ...added.map(({ id }) => id)]}
      />
    );

  return (
    <ProfileForm
      title="Your topics"
      intro="Pick the technologies you want to follow, speak about or get alerts for."
      action={editTopicsPath}
      save="Save topics"
      isChanged={(form) => isTopicsChanged(saved, form)}
      result={result}
    >
      <div className={styles.group}>
        {chipsOf("Your own", own)}
        {groups.map(({ category, label }) =>
          chipsOf(
            label,
            shared.filter((topic) => topic.category === category),
          ),
        )}
        {chipsOf("More topics", others)}
        <div className={styles.add}>
          <TextField
            key={typed.count}
            name="newTopic"
            label="Not listed? Add your own"
            placeholder="e.g. Ktor plugins"
            autoComplete="off"
            maxLength={TOPIC_NAME_MAX}
            hint="One you untick is deleted when you save"
            error={typed.error ?? result?.errors?.newTopic}
          />
          <Button type="submit" name="intent" value="add" emphasis="tonal" onClick={add}>
            <Icon name="add" />
            Add topic
          </Button>
        </div>
      </div>
    </ProfileForm>
  );
}

function unique(topics: readonly Topic[]): Topic[] {
  return [...new Map(topics.map((topic) => [topic.id, topic])).values()];
}
