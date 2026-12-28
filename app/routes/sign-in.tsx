import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { safeReturnPath } from "~/core/return-path";
import { loadViewer } from "~/core/viewer.server";
import { SignIn } from "~/features/auth/sign-in";
import { signInContentFor } from "~/features/auth/sign-in-content";
import { plannedPages } from "~/shell/navigation";
import type { PageHandle } from "~/shell/page-handle";
import type { Route } from "./+types/sign-in";

export const handle: PageHandle = { standalone: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const returnTo = safeReturnPath(new URL(request.url).searchParams.get("returnTo"));
  const { viewer, headers } = await loadViewer(request, context.get(configContext));
  if (viewer) return redirect(returnTo, { headers });
  return data({ returnTo }, { headers });
}

export function meta() {
  return [
    ...pageMeta("Sign in", "Sign in to Android254 with GitHub, on the same account as in the app."),
    { name: "robots", content: "noindex" },
  ];
}

export default function SignInRoute({ loaderData: { returnTo } }: Route.ComponentProps) {
  // A form that isn't built yet can't keep its promises, so it gets the general page.
  // The pages that introduce a form are open to everyone, so they get it too.
  const page = returnTo.split(/[?#]/)[0] ?? "";
  const hasNoForm = page === "/speak" || page === "/sponsor" || page in plannedPages;
  return <SignIn content={signInContentFor(hasNoForm ? "/" : returnTo)} returnTo={returnTo} />;
}
