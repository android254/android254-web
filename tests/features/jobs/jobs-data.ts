import type { Job } from "~/features/jobs/jobs";

export function job(changes: Partial<Job> = {}): Job {
  return {
    id: "j1",
    title: "Android engineer",
    company: "Kasha Health",
    location: "Nairobi",
    workMode: "HYBRID",
    employmentType: "FULL_TIME",
    seniority: "SENIOR",
    placement: { type: "STANDARD" },
    salaryRange: {
      min: { amountCents: 15_000_000, currency: "KES" },
      max: { amountCents: 25_000_000, currency: "KES" },
    },
    status: "OPEN",
    postedAt: "2027-01-18T09:00:00Z",
    closesAt: null,
    applyUrl: "https://www.kasha.example.com/careers",
    description: "Build the patient app.",
    topicIds: ["top_compose"],
    responsibilities: [{ title: "Own the Android app", detail: null }],
    companyAbout: null,
    ...changes,
  };
}
