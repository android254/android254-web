import { data, redirect, useLocation } from "react-router";
import { configContext } from "~/core/config.server";
import { useHasScripts } from "~/core/has-scripts";
import { pageMeta } from "~/core/meta";
import type { MentorResult } from "~/features/members/ask-to-mentor";
import { MemberPage } from "~/features/members/member-page";
import { memberPath, membersPath, toDetails, toTalkRow } from "~/features/members/members";
import { openMembers } from "~/features/members/members.server";
import { orFailed } from "~/features/profile/or-failed";
import { profilePath } from "~/features/profile/profile";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/member";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const [viewer, member, talks, topics, chapters, hasAsked] = await Promise.all([
    members.viewer(),
    members.find(id),
    members.talks(id),
    members.topics(),
    members.chapters(),
    members.hasAskedToMentor(id),
  ]);
  if (!viewer.ok || !member.ok) {
    if ([viewer, member].some((result) => !result.ok && result.reason === "signedOut")) {
      return members.signIn(memberPath(id));
    }
    // Also for a member who blocked the viewer, or the other way round.
    if (!member.ok && member.reason === "notFound") throw data(null, { status: 404, headers });
    return data({ member: null, id }, { status: 503, headers });
  }
  if (viewer.value.id === member.value.id) return redirect(profilePath, { headers });

  const chapter = chapters.ok
    ? chapters.value.items.find((one) => one.id === member.value.homeChapterId)
    : undefined;
  const now = new Date();
  return data(
    {
      id,
      member: toDetails(
        member.value,
        viewer.value,
        topics.ok ? topics.value : [],
        chapter?.city ?? null,
      ),
      talks: talks.ok ? talks.value.items.map((talk) => toTalkRow(talk, now)) : null,
      hasAsked,
    },
    { headers },
  );
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const asked = await members.askToMentor(id);
  // A conflict is a member who has already asked, such as in the app.
  if (asked.ok || asked.reason === "conflict")
    return data<MentorResult>({ done: true }, { headers });
  if (asked.reason === "signedOut") return members.signIn(memberPath(id));
  const isClosed = asked.reason === "invalid" || asked.reason === "notFound";
  return data<MentorResult>(
    { problem: isClosed ? "closed" : "failed" },
    { status: isClosed ? 409 : 503, headers },
  );
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    ...pageMeta(loaderData?.member?.name ?? "Member", "An Android254 member."),
    { name: "robots", content: "noindex" },
  ];
}

// The search the member was opened from. The server doesn't know it, so it waits for scripts.
function useMembersPath(): string {
  const hasScripts = useHasScripts();
  const state = useLocation().state as { from?: unknown } | null;
  const from = hasScripts && state?.from;
  return typeof from === "string" && from.startsWith(membersPath) ? from : membersPath;
}

export default function MemberRoute({ loaderData, actionData }: Route.ComponentProps) {
  const back = useMembersPath();
  if (!loaderData.member) {
    return <Unavailable title="Couldn’t load this profile" retry={memberPath(loaderData.id)} />;
  }
  return <MemberPage {...loaderData} back={back} result={actionData} />;
}
