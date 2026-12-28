import { redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { requireSameOrigin } from "~/core/same-origin.server";
import { signOut } from "~/features/auth/github-sign-in.server";
import type { Route } from "./+types/sign-out";

export function loader() {
  return redirect("/");
}

export function action({ request, context }: Route.ActionArgs) {
  requireSameOrigin(request);
  return signOut(request, context.get(configContext));
}
