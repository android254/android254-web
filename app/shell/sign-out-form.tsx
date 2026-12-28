import type { ReactNode } from "react";
import { Form, useLocation } from "react-router";

// A full page load, so nothing about the member stays in memory after they leave.
export function SignOutForm({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  return (
    <Form method="post" action="/auth/sign-out" reloadDocument>
      <input type="hidden" name="returnTo" value={pathname + search} />
      {children}
    </Form>
  );
}
