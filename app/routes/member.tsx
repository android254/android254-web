import { data, redirect, useLocation } from "react-router";
import { configContext } from "~/core/config.server";
import { useHasScripts } from "~/core/has-scripts";
import { pageMeta } from "~/core/meta";
import {
  connectionsPath,
  NOTE_MAX,
  readIntent,
  readNote,
  readReason,
  toConnection,
  type MemberResult,
} from "~/features/members/connections";
import { MemberPage } from "~/features/members/member-page";
import {
  blockedPath,
  memberPath,
  membersPath,
  toDetails,
  toTalkRow,
} from "~/features/members/members";
import { openMembers } from "~/features/members/members.server";
import { orFailed } from "~/core/or-failed";
import { profilePath } from "~/features/profile/profile";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/member";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const [viewer, member, talks, topics, chapters, hasAsked, connection] = await Promise.all([
    members.viewer(),
    members.find(id),
    members.talks(id),
    members.topics(),
    members.chapters(),
    members.hasAskedToMentor(id),
    members.connection(id),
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
      connection: connection.ok ? toConnection(connection.value) : null,
    },
    { headers },
  );
}

export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const form = await request.formData();
  const { headers, ...members } = openMembers(request, context.get(configContext));
  const intent = readIntent(form);
  const answer = (result: MemberResult, status = 200) =>
    data<MemberResult>({ intent, ...result }, { status, headers });
  if (!intent) return answer({ problem: "failed" }, 400);
  const note = readNote(form);
  if (note && note.length > NOTE_MAX) return answer({ problem: "note" }, 400);
  const reason = readReason(form);
  if (intent === "report" && !reason) return answer({ problem: "reason" }, 400);

  const changed = await members.change(id, intent, { note, reason });
  // A conflict is something the member has already done, such as in the app.
  if (changed.ok || changed.reason === "conflict") {
    return intent === "block" ? redirect(blockedPath, { headers }) : answer({ done: true });
  }
  if (changed.reason === "signedOut") return members.signIn(memberPath(id));
  if (changed.reason === "unavailable") return answer({ problem: "failed" }, 503);
  return answer({ problem: intent === "mentor" ? "mentor" : "gone" }, 409);
}

// Says what failed when the connection dropped, so the message shows where it was pressed.
export async function clientAction({ request, serverAction }: Route.ClientActionArgs) {
  const intent = readIntent(await request.clone().formData());
  return orFailed(serverAction(), { intent });
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    ...pageMeta(loaderData?.member?.name ?? "Member", "An Android254 member."),
    { name: "robots", content: "noindex" },
  ];
}

// The page the member was opened from. The server doesn't know it, so it waits for scripts.
function useBack(): { to: string; label: string } {
  const hasScripts = useHasScripts();
  const state = useLocation().state as { from?: unknown } | null;
  const from = hasScripts && state?.from;
  if (from === connectionsPath) return { to: from, label: "Connections" };
  const isSearch = typeof from === "string" && from.startsWith(membersPath);
  return { to: isSearch ? from : membersPath, label: "Community" };
}

export default function MemberRoute({ loaderData, actionData }: Route.ComponentProps) {
  const back = useBack();
  if (!loaderData.member) {
    return <Unavailable title="Couldn’t load this profile" retry={memberPath(loaderData.id)} />;
  }
  return <MemberPage {...loaderData} back={back} result={actionData} />;
}
