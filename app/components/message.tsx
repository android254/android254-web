import type { ReactNode } from "react";
import { Link } from "react-router";

type MessageProps = { overline: string; title: string; children: ReactNode };

export function Message({ overline, title, children }: MessageProps) {
  return (
    <section className="page message">
      <p className="overline">{overline}</p>
      <h1 className="display">{title}</h1>
      <p className="lead">{children}</p>
      <Link className="button button-filled" to="/">
        Go to the home page
      </Link>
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
