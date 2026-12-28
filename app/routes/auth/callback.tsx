import { data, Link, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { finishGithubSignIn, wasCancelled } from "~/features/auth/github-sign-in.server";
import { Message } from "~/ui/message";
import type { Route } from "./+types/callback";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { signedIn, returnTo, headers } = await finishGithubSignIn(
    request,
    context.get(configContext),
  );
  if (signedIn || wasCancelled(request)) return redirect(returnTo, { headers });
  return data({ returnTo }, { status: 400, headers });
}

export function meta() {
  return [
    ...pageMeta("Couldn’t sign you in", "Sign-in with GitHub didn't finish."),
    { name: "robots", content: "noindex" },
  ];
}

export default function SignInFailed({ loaderData }: Route.ComponentProps) {
  const again = `/sign-in?${new URLSearchParams({ returnTo: loaderData.returnTo })}`;
  return (
    <Message overline="Sign-in" title="Couldn’t sign you in">
      Sign-in with GitHub didn&rsquo;t finish. <Link to={again}>Try again</Link>.
    </Message>
  );
}
