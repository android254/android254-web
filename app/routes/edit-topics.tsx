import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { EditTopics, type EditTopicsResult } from "~/features/profile/edit-topics";
import { orFailed } from "~/features/profile/or-failed";
import { problemOf } from "~/features/profile/problems";
import { editTopicsPath, profilePath } from "~/features/profile/profile";
import { openProfile } from "~/features/profile/profile.server";
import {
  addTopic,
  NAME_INVALID,
  newTopicsIn,
  readTopics,
  TOPICS_MAX,
  toTopicsUpdate,
} from "~/features/profile/topic-answers";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/edit-topics";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const [me, topics] = await Promise.all([profile.load(), profile.topics()]);
  if (me.ok && topics.ok) {
    const { topicIds, customTopics } = me.value;
    return data({ topics: [...topics.value, ...customTopics], picked: topicIds }, { headers });
  }
  if (!me.ok && me.reason === "signedOut") return profile.signIn(editTopicsPath);
  return data({ topics: null, picked: [] }, { status: 503, headers });
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const typed = String(form.get("newTopic") ?? "").trim();
  const isAdding = form.get("intent") === "add";
  let picked = readTopics(form);
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const stay = (result: EditTopicsResult, status = 200) =>
    data<EditTopicsResult>({ picked, ...result }, { status, headers });

  // A name that was typed but not added still counts.
  if (typed || isAdding) {
    const [me, topics] = await Promise.all([profile.load(), profile.topics()]);
    if (!me.ok || !topics.ok) {
      return stay({ problem: me.ok ? "failed" : problemOf(me.reason) }, 503);
    }
    const listed = [...topics.value, ...me.value.customTopics, ...newTopicsIn(picked)];
    const added = addTopic(typed, picked, listed);
    if ("error" in added) return stay({ errors: { newTopic: added.error } }, 422);
    picked = [...new Set([...picked, added.topic.id])];
    if (isAdding) return stay({});
  }
  if (picked.length > TOPICS_MAX) {
    const message = `You can follow up to ${TOPICS_MAX} topics. Untick some to save.`;
    return stay({ errors: { newTopic: message } }, 422);
  }

  const saved = await profile.saveTopics(toTopicsUpdate(picked));
  if (saved.ok) return redirect(`${profilePath}?updated=topics`, { headers });
  if (saved.reason === "invalid" && saved.field === "newTopics") {
    return stay({ errors: { newTopic: NAME_INVALID } }, 422);
  }
  return stay({ problem: problemOf(saved.reason) }, 503);
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta() {
  return [
    ...pageMeta("Your topics", "Choose the topics you follow on Android254."),
    { name: "robots", content: "noindex" },
  ];
}

export default function EditTopicsRoute({ loaderData, actionData }: Route.ComponentProps) {
  if (!loaderData.topics) {
    return <Unavailable title="Couldn’t load your topics" retry={editTopicsPath} />;
  }
  return <EditTopics topics={loaderData.topics} picked={loaderData.picked} result={actionData} />;
}
