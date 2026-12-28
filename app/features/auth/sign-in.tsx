import type { PointerEvent } from "react";
import { Form, Link } from "react-router";
import { AppLogo } from "~/ui/brand";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { MeetupBadge } from "~/ui/meetup-badge";
import { useSending } from "~/ui/use-sending";
import type { SignInContent } from "./sign-in-content";
import styles from "./sign-in.module.css";
import { TypedGreeting } from "./typed-greeting";

type SignInProps = { content: SignInContent; returnTo: string };

const MAX_DRIFT_PIXELS = 60;

// The glow drifts a little towards the mouse.
function driftGlow(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const { style, clientWidth, clientHeight } = event.currentTarget;
  const x = (event.clientX / clientWidth - 0.5) * 2 * MAX_DRIFT_PIXELS;
  const y = (event.clientY / clientHeight - 0.5) * 2 * MAX_DRIFT_PIXELS;
  style.setProperty("--drift", `${x}px ${y}px`);
}

// Opens beside the page, so reading the rules never loses the page to return to.
function RulesLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} target="_blank">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </Link>
  );
}

export function SignIn({ content, returnTo }: SignInProps) {
  const { sending, onSubmit } = useSending();
  return (
    <div className={styles.page} onPointerMove={driftGlow}>
      <Link className={styles.home} to="/" aria-label="Android254, home">
        <AppLogo size={40} />
        <span className={styles.wordmark}>Android254</span>
      </Link>
      <div className={styles.badge}>
        <MeetupBadge roles={content.roles} />
      </div>
      <section className={styles.content}>
        <h1 className={styles.title}>
          {typeof content.title === "string" ? content.title : <TypedGreeting {...content.title} />}
        </h1>
        <p className={styles.intro}>{content.intro}</p>
        {/* A full page load, so coming back from GitHub never finds the page half-sent. */}
        <Form
          method="post"
          action="/auth/github"
          reloadDocument
          onSubmit={onSubmit}
          className={styles.form}
        >
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" large busy={sending}>
            {!sending && <Icon name="github" />}
            {sending ? "Opening GitHub…" : "Continue with GitHub"}
          </Button>
        </Form>
      </section>
      <p className={styles.legal}>
        By continuing you agree to the Android254{" "}
        <RulesLink to="/code-of-conduct">Code of Conduct</RulesLink> and{" "}
        <RulesLink to="/terms">Terms</RulesLink>.
      </p>
    </div>
  );
}
