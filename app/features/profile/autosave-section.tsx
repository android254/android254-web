import type { FormEventHandler, ReactNode } from "react";
import type { FetcherWithComponents } from "react-router";
import { problems, type Problem } from "~/features/editing/problems";
import { Button } from "~/ui/button";
import styles from "./autosave.module.css";

export type SaveResult = { saved?: true; problem?: Problem };

type AutosaveSectionProps = {
  title: string;
  text?: string;
  action: string;
  // Tells the sections of a page apart.
  group: string;
  fetcher: FetcherWithComponents<SaveResult>;
  saving: boolean;
  result?: SaveResult;
  onChange?: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
};

// A section that saves as soon as something in it changes. Without scripts it has a button.
export function AutosaveSection(props: AutosaveSectionProps) {
  const { title, text, action, group, fetcher, saving, result, onChange, children } = props;
  return (
    <section>
      <div className={styles.heading}>
        <h2>{title}</h2>
        <span className={styles.quiet} role="status">
          {saving ? "Saving…" : result?.saved && "Saved"}
        </span>
      </div>
      {text && <p className={styles.text}>{text}</p>}
      <fetcher.Form method="post" action={action} onChange={onChange}>
        <input type="hidden" name="group" value={group} />
        {children}
        <div className={styles.withoutScripts}>
          <Button type="submit" name="intent" value="save" emphasis="tonal">
            Save
          </Button>
        </div>
      </fetcher.Form>
      <div role="alert">{!saving && result?.problem && problems[result.problem]}</div>
    </section>
  );
}
