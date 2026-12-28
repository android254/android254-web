import type { ReactNode } from "react";
import { Form, useLocation } from "react-router";
import { Button } from "~/ui/button";
import { useSending } from "~/ui/use-sending";

// A full page load, so nothing about the member stays in memory after they leave.
export function SignOutForm({ children }: { children: (sending: boolean) => ReactNode }) {
  const { pathname, search } = useLocation();
  const { sending, onSubmit } = useSending();
  return (
    <Form method="post" action="/auth/sign-out" reloadDocument onSubmit={onSubmit}>
      <input type="hidden" name="returnTo" value={pathname + search} />
      {children(sending)}
    </Form>
  );
}

export function SignOutButton() {
  return (
    <SignOutForm>
      {(sending) => (
        <Button type="submit" emphasis="outlined" busy={sending}>
          {sending ? "Signing out…" : "Sign out"}
        </Button>
      )}
    </SignOutForm>
  );
}
