import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { SpeakPage } from "~/features/speak/speak-page";
import { newTalk } from "~/features/speak/talk";
import { findErrors, readAnswers, stepOf } from "~/features/speak/talk-answers";
import { TalkForm, type Intent, type TalkFormResult } from "~/features/speak/talk-form";
import { stepPath, submittedPath, talksPath, talkSteps } from "~/features/speak/talk-steps";
import { TalkUnavailable } from "~/features/speak/talk-unavailable";
import { openTalks, talkIdIn } from "~/features/speak/talks.server";
import { BothApps } from "~/shell/get-app";
import type { Route } from "./+types/talk-form";

const stepAt = (name: string) => talkSteps.find((step) => step.name === name);

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const step = stepAt(params.step);
  if (!step) throw data(null, { status: 404 });
  const config = context.get(configContext);
  const url = new URL(request.url);
  const talks = openTalks(request, config);
  const { headers } = talks;
  const go = (path: string) => redirect(path, { headers });
  const signIn = () =>
    go(`/sign-in?${new URLSearchParams({ returnTo: url.pathname + url.search })}`);
  const unavailable = () =>
    data({ talk: null, retry: url.pathname + url.search }, { status: 503, headers });

  const id = talkIdIn(request);
  if (!id) {
    const mine = await talks.list();
    if (!mine.ok) return mine.reason === "signedOut" ? signIn() : unavailable();
    return go(mine.value.items.length > 0 ? talksPath : stepPath("pitch", crypto.randomUUID()));
  }

  const [found, topics] = await Promise.all([
    talks.load(id),
    step.name === "pitch" ? talks.topics() : null,
  ]);
  if (!found.ok && found.reason === "signedOut") return signIn();
  if (!found.ok && found.reason !== "notFound") return unavailable();
  if (topics && !topics.ok) return unavailable();
  if (!found.ok && step.name !== "pitch") return go(stepPath("pitch", id));
  if (found.ok && found.value.status.type !== "DRAFT") return go(talksPath);

  const talk = found.ok ? found.value : newTalk(id);
  return data(
    {
      talk,
      topics: topics?.value.items.map(({ id, name }) => ({ id, name })) ?? [],
      // The backend sent the talk back to this step.
      errors: url.searchParams.has("check") ? findErrors(step.name, talk) : undefined,
      playStoreUrl: config.playStoreUrl,
    },
    { headers },
  );
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const step = stepAt(params.step);
  if (!step) throw data(null, { status: 404 });
  const id = talkIdIn(request);
  if (!id) return redirect("/speak/pitch");

  const form = await request.formData();
  const intent = form.get("intent") as Intent;
  const answers = readAnswers(step.name, form);
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const go = (path: string) => redirect(path, { headers });
  const stay = (result: TalkFormResult, status = 200) =>
    data<TalkFormResult>({ answers, ...result }, { status, headers });

  if (intent === "addTakeaway") {
    return stay({ answers: { ...answers, outline: `${answers.outline ?? ""}\n` } });
  }
  if (intent === "continue") {
    const errors = findErrors(step.name, answers);
    if (Object.keys(errors).length > 0) return stay({ errors }, 422);
  }

  const saved = await talks.save(id, answers);
  if (!saved.ok) {
    if (saved.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
    if (saved.reason === "conflict") return go(submittedPath(id));
    return stay({ problem: "save" }, 503);
  }

  const index = talkSteps.indexOf(step);
  const next = talkSteps[index + 1];
  if (intent === "save") return stay({ saved: true });
  if (intent === "back") return go(stepPath(talkSteps[index - 1]?.name ?? "pitch", id));
  if (next) return go(stepPath(next.name, id));

  const submitted = await talks.submit(id);
  if (submitted.ok) return go(submittedPath(id));
  if (submitted.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
  if (submitted.reason === "invalid") {
    if (submitted.field === "panelists") return stay({ problem: "panel" }, 422);
    const refused = stepOf(submitted.field);
    if (refused) return go(`${stepPath(refused, id)}&check=1`);
  }
  if (submitted.reason === "conflict") {
    // Either it was sent twice, or the call isn't taking talks.
    const latest = await talks.load(id);
    if (latest.ok && latest.value.status.type !== "DRAFT") return go(submittedPath(id));
  }
  return stay({ problem: "submit" }, 503);
}

// Without this, losing the connection would replace the form, and everything typed in it, with the
// error page.
export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof TypeError) return data<TalkFormResult>({ problem: "save" }, 503);
    throw error;
  }
}

export function meta({ params }: Route.MetaArgs) {
  const label = stepAt(params.step)?.label;
  return [
    ...pageMeta(
      label ? `Submit a talk: ${label}` : "Submit a talk",
      "Pitch a talk for an Android254 meetup.",
    ),
    { name: "robots", content: "noindex" },
  ];
}

export default function TalkFormRoute({ params, loaderData, actionData }: Route.ComponentProps) {
  const step = stepAt(params.step);
  if (!step) return null;
  if (!loaderData.talk) {
    return <TalkUnavailable title="Couldn’t open your talk" retry={loaderData.retry} />;
  }
  const { talk, topics, errors, playStoreUrl } = loaderData;
  return (
    <SpeakPage apps={<BothApps playStoreUrl={playStoreUrl} />}>
      <TalkForm step={step} talk={talk} topics={topics} result={actionData ?? { errors }} />
    </SpeakPage>
  );
}
