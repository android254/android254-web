import { useEffect, useRef, useState, type ReactNode } from "react";
import { Form, useBlocker, useNavigation } from "react-router";
import { BackLink } from "~/ui/back-link";
import { Button, ButtonLink } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { profilePath } from "./profile";
import styles from "./profile-form.module.css";
import page from "./profile-page.module.css";

export type Problem = "failed" | "signedOut";

type ProfileFormProps = {
  title: string;
  intro: string;
  action: string;
  save: string;
  // Changes with every answer from the server.
  result?: { errors?: object; problem?: Problem };
  children: ReactNode;
};

// The page and buttons that both profile forms share.
export function ProfileForm({ title, intro, action, save, result, children }: ProfileFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const [changed, setChanged] = useState(false);
  const sending = useNavigation().formData?.get("intent") === "save";

  // Moves the keyboard and screen readers to the first problem.
  useEffect(() => {
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (invalid && result?.errors) invalid.focus();
    else if (result?.problem) problem.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  return (
    <div className={page.columns}>
      <div className={page.side}>
        <BackLink to={profilePath}>Your profile</BackLink>
        <header>
          <h1 className={page.title}>{title}</h1>
          <p className={page.quiet}>{intro}</p>
        </header>
      </div>
      <Form
        className={styles.form}
        ref={form}
        method="post"
        action={action}
        noValidate
        preventScrollReset
        onChange={() => setChanged(true)}
        onSubmit={(event) => {
          if (sending) event.preventDefault();
        }}
      >
        {children}
        <div className={styles.problem} role="alert" ref={problem}>
          {result?.problem && !sending && problems[result.problem]}
        </div>
        <div className={styles.actions}>
          <ButtonLink to={profilePath} emphasis="text">
            Cancel
          </ButtonLink>
          <Button type="submit" name="intent" value="save" busy={sending}>
            {save}
          </Button>
        </div>
      </Form>
      <DiscardChanges changed={changed} />
    </div>
  );
}

const problems: Record<Problem, ReactNode> = {
  failed: (
    <InlineNote tone="error" title="Couldn’t save your changes">
      They’re still here. Check your connection and try again.
    </InlineNote>
  ),
  signedOut: (
    <InlineNote tone="error" title="You’re signed out">
      Your changes are still here.{" "}
      <a href="/sign-in" target="_blank">
        Sign in in a new tab
      </a>
      , then come back and try again.
    </InlineNote>
  ),
};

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
