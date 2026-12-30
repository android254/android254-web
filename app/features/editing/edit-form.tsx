import { useEffect, useRef, useState, type ReactNode } from "react";
import { Form, useBlocker, useNavigation } from "react-router";
import { useHasScripts } from "~/core/has-scripts";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { TwoColumns } from "~/ui/two-columns";
import styles from "./edit-form.module.css";
import { problems, type Problem } from "./problems";

type EditFormProps = {
  title: string;
  intro: string;
  // Where the back link and "Cancel" lead.
  back: { to: string; label: string };
  action: string;
  save: string;
  // Whether the form differs from what's saved.
  isChanged: (form: FormData) => boolean;
  hasFile?: boolean;
  // Can be saved as it opens, so leaving it loses nothing.
  hasDefaults?: boolean;
  // Changes with every answer from the server.
  result?: { errors?: object; problem?: Problem };
  // Beside the title, such as a way to remove what's edited.
  aside?: ReactNode;
  children: ReactNode;
};

// The page and buttons that every page for changing something shares.
export function EditForm({
  title,
  intro,
  back,
  action,
  save,
  isChanged,
  hasFile = false,
  hasDefaults = false,
  result,
  aside,
  children,
}: EditFormProps) {
  const hasScripts = useHasScripts();
  const form = useRef<HTMLFormElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const [changed, setChanged] = useState(false);
  const sending = useNavigation().formData?.get("intent") === "save";

  const check = () => {
    if (form.current) setChanged(isChanged(new FormData(form.current)));
  };
  // Adding a topic changes the form without the browser saying so.
  useEffect(check);

  // Moves the keyboard and screen readers to the first problem.
  useEffect(() => {
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (invalid && result?.errors) invalid.focus();
    else if (result?.problem) problem.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  return (
    <TwoColumns
      side={
        <>
          <BackLink to={back.to}>{back.label}</BackLink>
          <header className={styles.header}>
            <h1>{title}</h1>
            <p>{intro}</p>
          </header>
          {aside}
        </>
      }
    >
      <Form
        className={styles.form}
        ref={form}
        method="post"
        action={action}
        encType={hasFile ? "multipart/form-data" : undefined}
        noValidate
        preventScrollReset
        onChange={check}
        onSubmit={(event) => {
          if (sending) event.preventDefault();
        }}
      >
        {children}
        <div className={styles.problem} role="alert" ref={problem}>
          {result?.problem && !sending && problems[result.problem]}
        </div>
        <div className={styles.actions}>
          <ButtonLink to={back.to} emphasis="text">
            Cancel
          </ButtonLink>
          <Button
            type="submit"
            name="intent"
            value="save"
            busy={sending}
            disabled={hasScripts && !changed && !sending}
          >
            {save}
          </Button>
        </div>
      </Form>
      <DiscardChanges changed={changed && !hasDefaults} />
    </TwoColumns>
  );
}

// Asks before leaving with changes that aren't saved, as the app does.
function DiscardChanges({ changed }: { changed: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const saving = useNavigation().formMethod === "POST";
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      changed && !saving && currentLocation.pathname !== nextLocation.pathname,
  );
  const isBlocked = blocker.state === "blocked";

  useEffect(() => {
    if (isBlocked) dialog.current?.showModal();
    else dialog.current?.close();
  }, [isBlocked]);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="discard-title"
      onClose={() => blocker.state === "blocked" && blocker.reset()}
    >
      <h2 id="discard-title">Discard changes?</h2>
      <p>Your edits won’t be saved.</p>
      <div>
        <Button emphasis="text" onClick={() => blocker.reset?.()}>
          Keep editing
        </Button>
        <Button emphasis="danger" onClick={() => blocker.proceed?.()}>
          Discard
        </Button>
      </div>
    </dialog>
  );
}
