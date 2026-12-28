import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { SpeakPage } from "~/features/speak/speak-page";
import { isPanelComplete, isSent, newTalk } from "~/features/speak/talk";
import {
  findErrors,
  findMonthError,
  firstUnfinishedStep,
  readAnswers,
  stepOf,
  TRACKS_MAX,
  type TalkAnswers,
} from "~/features/speak/talk-answers";
import { TalkForm, type Intent, type TalkFormResult } from "~/features/speak/talk-form";
import {
  stepPath,
  submittedPath,
  stepsFor,
  talkPath,
  talksPath,
  talkSteps,
  type StepName,
  type TalkStep,
} from "~/features/speak/talk-steps";
import {
  changeDraft,
  draftOf,
  dropDraft,
  finishSaving,
  keepDraft,
  addToDraft,
  markStale,
  saveDraft,
  type Draft,
} from "~/features/speak/talk-draft";
import { openTalks, talkIdIn, type Talks } from "~/features/speak/talks.server";
import { OWN_TOPICS_MAX, topicNamed, type Topic } from "~/features/topics/topics";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/talk-form";

export const handle: PageHandle = { hideFooter: true };

const stepAt = (name: string) => talkSteps.find((step) => step.name === name);

export async function loader({ request, url, params, context }: Route.LoaderArgs) {
  const step = stepAt(params.step);
  if (!step) throw data(null, { status: 404 });
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const go = (path: string) => redirect(path, { headers });
  const signIn = () =>
    go(`/sign-in?${new URLSearchParams({ returnTo: url.pathname + url.search })}`);
  const unavailable = () =>
    data({ talk: null, retry: url.pathname + url.search }, { status: 503, headers });

  const id = talkIdIn(request);
  if (!id) {
    const [mine, topics, months] = await Promise.all([
      talks.list(),
      talks.topics(),
      talks.months(),
    ]);
    if (!mine.ok) return mine.reason === "signedOut" ? signIn() : unavailable();
    if (mine.value.items.length > 0) return go(talksPath);
    if (step.name !== "pitch") return go("/speak/pitch");
    if (!topics.ok) return unavailable();
    // The form sends the new talk's ID itself, so a first talk opens without another round trip.
    const draft = {
      talk: newTalk(crypto.randomUUID()),
      topics: topics.value.items,
      months,
    };
    return data(stepData(step, draft, false), { headers });
  }

  const [found, topics, months] = await Promise.all([
    talks.load(id),
    step.name === "pitch" ? talks.topics() : null,
    step.name === "pitch" ? talks.months() : null,
  ]);
  if (!found.ok && found.reason === "signedOut") return signIn();
  if (!found.ok && found.reason !== "notFound") return unavailable();
  if (topics && !topics.ok) return unavailable();
  if (!found.ok && step.name !== "pitch") return go(stepPath("pitch", id));
  if (found.ok && found.value.status.type !== "DRAFT" && !isSent(found.value)) {
    return go(talkPath(id));
  }

  const talk = found.ok ? found.value : newTalk(id);
  if (!stepsFor(talk.format).includes(step)) return go(stepPath("pitch", id));
  const draft = { talk, topics: topics?.value.items ?? null, months };
  return data(stepData(step, draft, url.searchParams.has("check")), { headers });
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const step = stepAt(params.step);
  if (!step) throw data(null, { status: 404 });
  const id = talkIdIn(request);
  if (!id) return redirect("/speak/pitch");

  const form = await request.formData();
  const intent = form.get("intent") as Intent;
  const sent = form.get("isSent") === "true";
  let answers = readAnswers(step.name, form);
  const talks = openTalks(request, context.get(configContext));
  const { headers } = talks;
  const go = (path: string) => redirect(path, { headers });
  const stay = (result: TalkFormResult, status = 200) =>
    data<TalkFormResult>({ answers, ...result }, { status, headers });

  if (intent === "cancel") return go(talkPath(id));
  if (intent === "discard" || (intent === "leave" && isBlank(step, answers))) return go(talksPath);
  if (intent === "addTakeaway") {
    return stay({ answers: { ...answers, outline: `${answers.outline ?? ""}\n` } });
  }
  const newTopic = String(form.get("newTopic") ?? "").trim();
  if (intent === "addTopic" && !newTopic) {
    return stay({ errors: { newTopic: "Type a name for your track" } }, 422);
  }
  if (newTopic && !["back", "leave"].includes(intent)) {
    const added = await addTopic(newTopic, answers, talks);
    if ("error" in added) return stay({ errors: { newTopic: added.error } }, 422);
    answers = added.answers;
    if (intent === "addTopic") return stay({ addedTopic: added.topic });
  }
  if (intent === "search") {
    const query = String(form.get("member") ?? "").trim();
    if (query.length < 2) return stay({ errors: { search: "Type at least 2 letters" } }, 422);
    const found = await talks.findMembers(query);
    if (found.ok) return stay({ search: { query, members: found.value.items } });
    if (found.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
    return stay({ errors: { search: "Couldn’t load members. Try again." } }, 503);
  }
  const untitled = withoutTitle(step, intent, answers);
  if (untitled) return stay(untitled, 422);
  // A sent talk has to stay complete.
  if (intent === "continue" || (sent && !intent.startsWith("invite:"))) {
    const errors = findErrors(step.name, answers);
    if (Object.keys(errors).length > 0) return stay({ errors }, 422);
  }

  if (intent.startsWith("invite:") && form.get("savedRole") !== answers.ownRole) {
    const saved = await talks.save(id, answers, sent);
    if (!saved.ok)
      return stay({ problem: saved.reason === "signedOut" ? "signedOut" : "save" }, 503);
  }
  if (intent.startsWith("invite:")) {
    const role = form.get("inviteRole") === "MODERATOR" ? "MODERATOR" : "PANELIST";
    const memberId = intent.slice("invite:".length);
    const invited = await talks.invite(id, memberId, role);
    if (invited.ok) return stay({ invited: invited.value });
    if (invited.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
    if (invited.reason === "conflict") return stay({ problem: "alreadyInvited" }, 409);
    if (invited.reason === "invalid") {
      return stay({ problem: invited.field === "panelists" ? "panelFull" : "cannotInvite" }, 422);
    }
    return stay({ problem: "invite" }, 503);
  }

  const saved = await talks.save(id, answers, sent);
  if (!saved.ok) {
    if (saved.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
    if (saved.reason === "conflict") {
      return sent ? stay({ problem: "closed" }, 409) : go(submittedPath(id));
    }
    return stay({ problem: "save" }, 503);
  }

  const steps = stepsFor(saved.value.format);
  const index = steps.indexOf(step);
  const next = steps[index + 1];
  if (intent === "save" || intent === "leave") return go(sent ? talkPath(id) : talksPath);
  const moved = movedTo(intent, steps, index);
  if (moved) return go(stepPath(moved, id));
  if (step.name === "panel" && !isPanelComplete(saved.value))
    return stay({ problem: "panel" }, 422);
  if (next) return go(stepPath(next.name, id));
  if (sent) return go(talkPath(id));

  const submitted = await talks.submit(id);
  if (submitted.ok) return go(submittedPath(id));
  if (submitted.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
  if (submitted.reason === "invalid") {
    const refused = stepOf(submitted.field);
    if (refused) return go(`${stepPath(refused, id)}&check=1`);
  }
  return stay({ problem: "submit" }, 503);
}

// Someone who leaves without filling anything in has nothing to save.
function isBlank(step: TalkStep, { title, topicIds }: TalkAnswers): boolean {
  return step.name === "pitch" && !title && !topicIds?.length;
}

// Every draft has a title, or people couldn't tell theirs apart.
function withoutTitle(
  step: TalkStep,
  intent: string,
  answers: TalkAnswers,
): TalkFormResult | undefined {
  if (step.name !== "pitch" || answers.title) return undefined;
  if (intent === "leave") return { problem: "untitled" };
  if (intent !== "save" && !intent.startsWith("go:")) return undefined;
  return { errors: { title: findErrors("pitch", answers).title } };
}

// Where "Back" or a step in the list leads.
function movedTo(intent: string, steps: readonly TalkStep[], index: number): StepName | undefined {
  if (intent === "back") return steps[index - 1]?.name ?? "pitch";
  if (!intent.startsWith("go:")) return undefined;
  return steps.find(({ name }) => `go:${name}` === intent)?.name ?? "pitch";
}

async function addTopic(
  name: string,
  answers: TalkAnswers,
  talks: Talks,
): Promise<{ error: string } | { topic: Topic; answers: TalkAnswers }> {
  const failed = { error: "Couldn’t add your track. Try again." };
  const full = { error: `Maximum ${TRACKS_MAX} tracks selected. Remove one to add your own.` };
  const picked = answers.topicIds ?? [];
  const pick = (topic: Topic) => ({
    topic,
    answers: { ...answers, topicIds: [...new Set([...picked, topic.id])] },
  });

  const topics = await talks.topics();
  if (!topics.ok) return failed;
  const existing = topicNamed(name, topics.value.items);
  if (existing && picked.includes(existing.id)) return pick(existing);
  if (picked.length >= TRACKS_MAX) return full;
  if (existing) return pick(existing);
  if (topics.value.items.filter(({ isCustom }) => isCustom).length >= OWN_TOPICS_MAX) {
    return {
      error: `You can create up to ${OWN_TOPICS_MAX} topics. Remove one from your profile.`,
    };
  }

  const created = await talks.createTopic(name, topics.value.followed);
  if (!created.ok) {
    return created.reason === "invalid"
      ? { error: "Use 2 to 30 letters or numbers, and no links" }
      : failed;
  }
  const topic = topicNamed(name, created.value);
  return topic ? pick(topic) : failed;
}

// The draft in the browser opens a step without asking the backend again.
export async function clientLoader({ request, params, serverLoader }: Route.ClientLoaderArgs) {
  const url = new URL(request.url);
  const id = url.searchParams.get("talk");
  const step = stepAt(params.step);
  const draft = draftOf(id);
  const isReady = draft && !draft.stale && (step?.name !== "pitch" || draft.topics);
  if (!step || (isReady && !stepsFor(draft.talk.format).includes(step))) return serverLoader();
  if (isReady) return stepData(step, draft, url.searchParams.has("check"));

  await finishSaving();
  const loaded = await serverLoader();
  if (!loaded.talk) return loaded;
  const kept = keepDraft({
    ...loaded,
    topics: step.name === "pitch" ? loaded.topics : null,
    months: step.name === "pitch" ? loaded.months : null,
  });
  // A new talk gets its own address, so the browser's Back button finds it.
  if (!id) throw redirect(stepPath("pitch", kept.talk.id));
  return { ...loaded, talk: kept.talk };
}
clientLoader.hydrate = true as const;

type OpenDraft = Pick<Draft, "talk" | "topics" | "months">;

// `check` means the backend sent the talk back to this step.
function stepData(step: TalkStep, { talk, topics, months }: OpenDraft, check: boolean) {
  return {
    talk,
    topics: topics ?? [],
    months: months ?? [],
    errors: check
      ? {
          ...findErrors(step.name, talk),
          ...(step.name === "pitch" && findMonthError(talk, months ?? [])),
        }
      : undefined,
    problem: check && step.name === "panel" ? ("panel" as const) : undefined,
  };
}

export async function clientAction({ request, params, serverAction }: Route.ClientActionArgs) {
  const step = stepAt(params.step);
  const draft = draftOf(new URL(request.url).searchParams.get("talk"));
  const form = await request.clone().formData();
  const intent = String(form.get("intent"));
  const moves = ["back", "leave"].includes(intent) || intent.startsWith("go:");
  const addsTopic =
    !moves &&
    !["cancel", "discard"].includes(intent) &&
    String(form.get("newTopic") ?? "").trim() !== "";
  if (
    !step ||
    !draft ||
    addsTopic ||
    !(moves || ["continue", "save", "cancel", "discard"].includes(intent))
  ) {
    return askServer(draft, intent, serverAction);
  }

  const { id } = draft.talk;
  const sent = isSent(draft.talk);
  if (intent === "cancel") {
    dropDraft(id);
    return redirect(talkPath(id));
  }
  const answers = readAnswers(step.name, form);
  const stay = (result: TalkFormResult, status = 200) =>
    data<TalkFormResult>({ answers, ...result }, { status });
  if (intent === "continue" || (sent && intent === "save")) {
    const errors = findErrors(step.name, answers);
    if (Object.keys(errors).length > 0) return stay({ errors }, 422);
  }

  if (intent === "discard" || (intent === "leave" && isBlank(step, answers))) {
    dropDraft(id);
    return redirect(talksPath);
  }
  const untitled = withoutTitle(step, intent, answers);
  if (untitled) return stay(untitled, 422);

  changeDraft(draft, answers);
  const steps = stepsFor(draft.talk.format);
  const index = steps.indexOf(step);
  const next = steps[index + 1];
  const submits = !sent && intent === "continue" && !next;
  const moved = movedTo(intent, steps, index);
  if (submits || (sent && intent === "save")) {
    const unfinished = firstUnfinishedStep(draft.talk);
    if (unfinished) {
      if (!sent) void saveDraft(draft);
      if (unfinished === step.name) return stay({ problem: "panel" }, 422);
      return redirect(`${stepPath(unfinished, id)}&check=1`);
    }
  }
  const saving = sent && intent !== "save" ? null : saveDraft(draft, { submit: submits });
  if (moved) return redirect(stepPath(moved, id));
  if (intent === "continue" && next) {
    return step.name === "panel" && !isPanelComplete(draft.talk)
      ? stay({ problem: "panel" }, 422)
      : redirect(stepPath(next.name, id));
  }

  const result = (await saving) ?? { ok: true };
  if (result.ok) {
    dropDraft(id);
    return redirect(submits ? submittedPath(id) : sent ? talkPath(id) : talksPath);
  }
  if (result.reason === "signedOut") return stay({ problem: "signedOut" }, 401);
  if (result.reason === "conflict" && sent) return stay({ problem: "closed" }, 409);
  if (result.reason === "conflict" && !submits) return redirect(submittedPath(id));
  const refused = result.reason === "invalid" ? stepOf(result.field) : undefined;
  if (refused) return redirect(`${stepPath(refused, id)}&check=1`);
  return stay({ problem: Object.keys(draft.unsaved).length > 0 ? "save" : "submit" }, 503);
}

const isObject = (value: unknown): value is TalkFormResult =>
  typeof value === "object" && value !== null && !(value instanceof Response);

async function askServer<T>(draft: Draft | null, intent: string, serverAction: () => Promise<T>) {
  if (draft && intent !== "search" && !isSent(draft.talk)) {
    const saved = await saveDraft(draft);
    if (!saved.ok) {
      const problem = saved.reason === "signedOut" ? "signedOut" : "save";
      return data<TalkFormResult>({ problem }, 503);
    }
    markStale(draft.talk.id);
  }
  try {
    const result = await serverAction();
    // The answer has what the action added, so the talk doesn't need to load again.
    if (draft && isObject(result)) addToDraft(draft, result);
    return result;
  } catch (error) {
    // Without this, losing the connection would replace the form, and everything typed in it, with
    // the error page.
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
    return <Unavailable title="Couldn’t open your talk" retry={loaderData.retry} />;
  }
  const { talk, topics, months, errors, problem } = loaderData;
  return (
    <SpeakPage step={step.name} talk={talk}>
      <TalkForm
        step={step}
        talk={talk}
        topics={topics}
        months={months}
        result={actionData ?? { errors, problem }}
      />
    </SpeakPage>
  );
}
