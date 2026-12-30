import { data, useLocation } from "react-router";
import { configContext } from "~/core/config.server";
import { useHasScripts } from "~/core/has-scripts";
import { pageMeta } from "~/core/meta";
import { orFailed } from "~/core/or-failed";
import { JobPage } from "~/features/jobs/job-page";
import { jobPath, jobsPath, readIntent, toJobDetails } from "~/features/jobs/jobs";
import type { SaveResult } from "~/features/saving/save-icon";
import { openJobs } from "~/features/jobs/jobs.server";
import type { PageHandle } from "~/shell/page-handle";
import { Unavailable } from "~/ui/unavailable";
import type { Route } from "./+types/job";

export const handle: PageHandle = { hideFooter: true };

export async function loader({ request, context, params: { id } }: Route.LoaderArgs) {
  const { headers, ...jobs } = openJobs(request, context.get(configContext));
  const [job, saved, topics] = await Promise.all([jobs.find(id), jobs.savedIds(), jobs.topics()]);
  if (!job.ok) {
    if (job.reason === "notFound") throw data(null, { status: 404, headers });
    return data({ job: null, id }, { status: 503, headers });
  }
  return data(
    {
      id,
      job: toJobDetails(
        job.value,
        saved.ok ? saved.value.items : [],
        topics.ok ? topics.value : [],
        new Date(),
      ),
    },
    { headers },
  );
}

// Also used by the list.
export async function action({ request, context, params: { id } }: Route.ActionArgs) {
  const form = await request.formData();
  const { headers, ...jobs } = openJobs(request, context.get(configContext));
  const saved = await jobs.change(id, readIntent(form));
  if (saved.ok) return data<SaveResult>({ done: true }, { headers });
  if (saved.reason === "signedOut") return jobs.signIn(jobPath(id));
  return data<SaveResult>({ problem: "failed" }, { status: 503, headers });
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());

export function meta({ loaderData }: Route.MetaArgs) {
  const job = loaderData?.job;
  if (!job) return pageMeta("Job", "A job shared with the Android254 community.");
  return pageMeta(`${job.title}, ${job.company}`, `${job.location}. ${job.kind}.`);
}

// The search the job was opened from. The server doesn't know it, so it waits for scripts.
function useBack(): string {
  const hasScripts = useHasScripts();
  const state = useLocation().state as { from?: unknown } | null;
  const from = hasScripts && state?.from;
  return typeof from === "string" && from.startsWith(jobsPath) ? from : jobsPath;
}

export default function JobRoute({ loaderData, actionData }: Route.ComponentProps) {
  const back = useBack();
  if (!loaderData.job) {
    return <Unavailable title="Couldn’t load the job" retry={jobPath(loaderData.id)} />;
  }
  return <JobPage job={loaderData.job} back={back} result={actionData} />;
}
