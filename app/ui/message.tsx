import type { ReactNode } from "react";
import { ButtonLink } from "./button";
import styles from "./message.module.css";

type MessageProps = { overline: string; title: string; children: ReactNode };

export function Message({ overline, title, children }: MessageProps) {
  return (
    <section className={`page ${styles.message}`}>
      <p className="overline">{overline}</p>
      <h1 className="display">{title}</h1>
      <p className="lead">{children}</p>
      <ButtonLink to="/">Go to the home page</ButtonLink>
    </section>
  );
}

export function NotFoundMessage() {
  return (
    <Message overline="Error 404" title="Page not found">
      The link may be old, or the address mistyped.
    </Message>
  );
}
