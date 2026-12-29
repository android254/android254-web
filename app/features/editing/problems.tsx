import type { ReactNode } from "react";
import { InlineNote } from "~/ui/inline-note";

export type Problem = "failed" | "signedOut";

export const problemOf = (reason: string): Problem =>
  reason === "signedOut" ? "signedOut" : "failed";

export const problems: Record<Problem, ReactNode> = {
  failed: (
    <InlineNote tone="error" title="Couldn’t save your changes">
      Check your connection and try again.
    </InlineNote>
  ),
  signedOut: (
    <InlineNote tone="error" title="You’re signed out">
      <a href="/sign-in" target="_blank">
        Sign in in a new tab
      </a>
      , then come back and try again.
    </InlineNote>
  ),
};
