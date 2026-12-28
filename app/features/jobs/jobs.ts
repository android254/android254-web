import { ageOf } from "~/core/age";
import type { Topic } from "~/features/topics/topics";

export const jobsPath = "/jobs";
export const jobPath = (id: string) => `${jobsPath}/${encodeURIComponent(id)}`;

const SEARCH_MAX = 80;

type Money = { amountCents: number; currency: string };

// What the API sends.
export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  employmentType: string;
  seniority: string | null;
  placement: { type: string };
  salaryRange: { min: Money; max: Money } | null;
  status: string;
  postedAt: string;
  closesAt: string | null;
  applyUrl: string;
  description: string;
  topicIds: string[];
  responsibilities: { title: string; detail: string | null }[];
  companyAbout: string | null;
};

type Option = { value: string; label: string; api: string };

export const workModes: readonly Option[] = [
  { value: "remote", label: "Remote", api: "REMOTE" },
  { value: "hybrid", label: "Hybrid", api: "HYBRID" },
  { value: "on-site", label: "On-site", api: "ONSITE" },
];

export const employmentTypes: readonly Option[] = [
  { value: "full-time", label: "Full-time", api: "FULL_TIME" },
  { value: "part-time", label: "Part-time", api: "PART_TIME" },
  { value: "contract", label: "Contract", api: "CONTRACT" },
  { value: "internship", label: "Internship", api: "INTERNSHIP" },
];

const seniorities: Record<string, string> = {
  JUNIOR: "Junior",
  MID: "Mid-level",
  SENIOR: "Senior",
  LEAD: "Lead",
};

// In place of a topic: the ones the member follows.
export const MY_TOPICS = "mine";

// Empty for any.
export type JobSearch = {
  query: string;
  where: string;
  type: string;
  topic: string;
  savedOnly: boolean;
};

const known = (options: readonly Option[], value: string | null) =>
  options.find((option) => option.value === value)?.value ?? "";

export function readSearch(params: URLSearchParams): JobSearch {
  return {
    query: (params.get("q") ?? "").trim().slice(0, SEARCH_MAX),
    where: known(workModes, params.get("where")),
    type: known(employmentTypes, params.get("type")),
    topic: params.get("topic") ?? "",
    savedOnly: params.has("saved"),
  };
}

export const isSearching = ({ query, where, type, topic }: JobSearch) =>
  [query, where, type, topic].some(Boolean);

export function searchPath(search: Partial<JobSearch>, cursor: string | null = null): string {
  const { query, where, type, topic, savedOnly } = search;
  const params = new URLSearchParams({
    ...(query && { q: query }),
    ...(where && { where }),
    ...(type && { type }),
    ...(topic && { topic }),
    ...(savedOnly && { saved: "1" }),
    ...(cursor && { cursor }),
  });
  return params.size > 0 ? `${jobsPath}?${params}` : jobsPath;
}

export type JobRow = {
  id: string;
  title: string;
  company: string;
  location: string;
  // Such as "Hybrid · Full-time".
  kind: string;
  pay: string | null;
  // Such as "Posted 2 days ago".
  posted: string;
  isFeatured: boolean;
  isClosed: boolean;
  isSaved: boolean;
};

export type JobDetails = JobRow & {
  level: string | null;
  closes: string | null;
  description: string;
  responsibilities: Job["responsibilities"];
  topics: string[];
  companyAbout: string | null;
  // Null when it isn't a safe address.
  apply: { url: string; host: string } | null;
  // Other jobs about the same thing.
  similarPath: string;
};

const labelOf = (options: readonly Option[], api: string) =>
  options.find((option) => option.api === api)?.label;

const amountFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Jobs give pay for a month.
function payOf({ salaryRange }: Job): string | null {
  if (!salaryRange) return null;
  const { min, max } = salaryRange;
  const amounts = [min, max].map(({ amountCents }) => amountFormat.format(amountCents / 100));
  return `${min.currency} ${[...new Set(amounts)].join(" – ")} a month`;
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Nairobi",
  dateStyle: "medium",
});

export function toJobRow(job: Job, savedIds: readonly string[], now: Date): JobRow {
  const age = ageOf(new Date(job.postedAt), now);
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    kind: [labelOf(workModes, job.workMode), labelOf(employmentTypes, job.employmentType)]
      .filter(Boolean)
      .join(" · "),
    pay: payOf(job),
    posted: `Posted ${age === "Just now" ? "just now" : age}`,
    isFeatured: job.placement.type === "FEATURED",
    isClosed: job.status === "CLOSED" || (job.closesAt !== null && new Date(job.closesAt) <= now),
    isSaved: savedIds.includes(job.id),
  };
}

export function toJobDetails(
  job: Job,
  savedIds: readonly string[],
  topics: readonly Topic[],
  now: Date,
): JobDetails {
  const about = topics.filter(({ id }) => job.topicIds.includes(id));
  return {
    ...toJobRow(job, savedIds, now),
    level: seniorities[job.seniority ?? ""] ?? null,
    closes: job.closesAt && dateFormat.format(new Date(job.closesAt)),
    description: job.description,
    responsibilities: job.responsibilities,
    topics: about.map(({ name }) => name),
    companyAbout: job.companyAbout,
    apply: applyOf(job.applyUrl),
    similarPath: searchPath({ topic: about[0]?.id }),
  };
}

function applyOf(address: string): JobDetails["apply"] {
  if (!URL.canParse(address)) return null;
  const { protocol, href, host } = new URL(address);
  return protocol === "https:" ? { url: href, host: host.replace(/^www\./, "") } : null;
}

export type SaveIntent = "save" | "unsave";

export const readIntent = (form: FormData): SaveIntent =>
  form.get("intent") === "unsave" ? "unsave" : "save";

export type SaveJobResult = { done?: true; problem?: "failed" };
