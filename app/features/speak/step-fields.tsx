import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "~/ui/button";
import { ChoiceGroup } from "~/ui/choice-group";
import { Chips } from "~/ui/chips";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { OptionCards } from "~/ui/option-cards";
import { TextField } from "~/ui/text-field";
import styles from "./step-fields.module.css";
import { formats, levels, needsPanelists, type Talk, type Topic } from "./talk";
import {
  ABSTRACT_MAX,
  TAKEAWAYS_MAX,
  TITLE_MAX,
  TRACKS_MAX,
  type TalkErrors,
} from "./talk-answers";
import type { StepName } from "./talk-steps";

type StepFieldsProps = { talk: Talk; topics: readonly Topic[]; errors: TalkErrors };

export function StepFields({ step, ...props }: StepFieldsProps & { step: StepName }) {
  const Fields = fieldsOf[step];
  return (
    <div className={styles.fields}>
      <Fields {...props} />
    </div>
  );
}

const fieldsOf = {
  pitch: PitchFields,
  content: ContentFields,
  experience: ExperienceFields,
  materials: MaterialsFields,
};

const formatOptions = formats.map(({ minutes, ...format }) => ({
  ...format,
  badge: `${minutes} min`,
}));

function PitchFields({ talk, topics, errors }: StepFieldsProps) {
  return (
    <>
      <TextField
        name="title"
        label="Talk title"
        required
        defaultValue={talk.title}
        placeholder="e.g. Zero-recomposition UI"
        maxLength={TITLE_MAX}
        hint={`Keep it catchy, up to ${TITLE_MAX} characters`}
        error={errors.title}
      />
      <OptionCards
        label="Format"
        name="format"
        options={formatOptions}
        defaultValue={talk.format}
      />
      <Chips
        label="Tracks"
        overline={`Pick 1 to ${TRACKS_MAX}`}
        name="topic"
        options={topics.map(({ id, name }) => ({ value: id, label: name }))}
        defaultValues={talk.topicIds}
        max={{ count: TRACKS_MAX, message: `You can pick up to ${TRACKS_MAX} tracks` }}
        error={errors.topicIds}
      />
      <BlindReview />
    </>
  );
}

function ContentFields({ talk, errors }: StepFieldsProps) {
  return (
    <>
      <TextField
        name="abstract"
        label="Abstract"
        multiline
        required
        defaultValue={talk.abstract}
        maxLength={ABSTRACT_MAX}
        hint="Tip: three bullet points and a metric work best"
        error={errors.abstract}
      />
      <Takeaways outline={talk.outline} error={errors.outline} />
      <Chips
        label="Audience level"
        name="level"
        pickOne
        required
        options={levels}
        defaultValues={talk.level ? [talk.level] : []}
        error={errors.level}
      />
    </>
  );
}

function Takeaways({ outline, error }: { outline: string; error?: string }) {
  const saved = outline.split("\n");
  const [count, setCount] = useState(saved.length);
  const [added, setAdded] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (added) list.current?.querySelector<HTMLInputElement>(":scope > :last-child input")?.focus();
  }, [added, count]);

  // Without scripts, the button asks the server for another field.
  const add = (event: MouseEvent) => {
    event.preventDefault();
    setAdded(true);
    setCount(count + 1);
  };

  return (
    <ChoiceGroup label="Key takeaways" overline={`1 to ${TAKEAWAYS_MAX}`}>
      <div className={styles.takeaways} ref={list}>
        {Array.from({ length: count }, (_, index) => (
          <TextField
            key={index}
            name="takeaway"
            label={`Takeaway ${index + 1}`}
            defaultValue={saved[index]}
            error={index === 0 ? error : undefined}
          />
        ))}
      </div>
      {count < TAKEAWAYS_MAX && (
        <Button
          type="submit"
          name="intent"
          value="addTakeaway"
          emphasis="text"
          formNoValidate
          onClick={add}
        >
          <Icon name="add" />
          Add a takeaway
        </Button>
      )}
    </ChoiceGroup>
  );
}

const experiences = [
  {
    value: "first",
    title: "Not yet",
    description:
      "This would be my first talk. First-time speakers can get a mentor and a “First time speaking” label on their poster.",
  },
  {
    value: "before",
    title: "Yes, I have",
    description: "At a meetup, a conference or at work. Tell us roughly where and when.",
  },
];

function ExperienceFields({ talk }: StepFieldsProps) {
  const answer = talk.isFirstTimeSpeaker ? "first" : talk.priorSpeaking ? "before" : undefined;
  return (
    <>
      <InlineNote title="This won’t affect acceptance">
        Talks are reviewed blind. Reviewers never see your answer; organisers use it after selection
        to offer first-time speakers a mentor and a dry run.
      </InlineNote>
      <div className={styles.experience}>
        <OptionCards
          label="Have you given a talk before?"
          small
          name="experience"
          options={experiences}
          defaultValue={answer}
          hint="Organisers confirm your answer before any poster label appears."
        />
        <div className={styles.where}>
          <TextField
            name="priorSpeaking"
            label="Where and roughly when? (optional)"
            defaultValue={talk.priorSpeaking}
            hint="One or two is enough, e.g. a meetup in 2023"
          />
        </div>
      </div>
    </>
  );
}

function MaterialsFields({ talk, errors }: StepFieldsProps) {
  const [slides, repo] = talk.materialLinks;
  return (
    <>
      <TextField
        name="slides"
        label="Slide deck link"
        defaultValue={slides}
        hint="Google Slides, Speaker Deck, Canva or a PDF link"
        error={errors.slides}
      />
      <TextField
        name="repo"
        label="Demo repo"
        defaultValue={repo}
        hint="A sample project or a gist"
        error={errors.repo}
      />
      {needsPanelists(talk) ? (
        <InlineNote title="A panel needs a moderator and 2 to 4 panelists">
          Save this draft, then open it in the Android254 app to invite them and submit.
        </InlineNote>
      ) : (
        <BlindReview />
      )}
    </>
  );
}

function BlindReview() {
  return (
    <InlineNote title="Blind review">
      Community leads review talks anonymously, so every speaker gets a fair shot.
    </InlineNote>
  );
}
