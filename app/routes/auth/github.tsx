import { redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { requireSameOrigin } from "~/core/same-origin.server";
import { startGithubSignIn } from "~/features/auth/github-sign-in.server";
import type { Route } from "./+types/github";

export function loader() {
  return redirect("/sign-in");
}

export function action({ request, context }: Route.ActionArgs) {
  requireSameOrigin(request);
  return startGithubSignIn(request, context.get(configContext));
}
