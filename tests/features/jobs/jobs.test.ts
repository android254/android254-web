import { describe, expect, it } from "vitest";
import { readSearch, searchPath, toJobDetails, toJobRow, type Job } from "~/features/jobs/jobs";
import { topics } from "../speak/talk-api";
import { job } from "./jobs-data";

const now = new Date("2027-01-20T11:30:00Z");
const row = (changes: Partial<Job> = {}) => toJobRow(job(changes), ["j1"], now);
const details = (changes: Partial<Job> = {}) => toJobDetails(job(changes), [], topics, now);

describe("A job", () => {
  it("says what kind it is, what it pays and when it was posted", () => {
    expect(row()).toMatchObject({
      kind: "Hybrid · Full-time",
      pay: "KES 150K – 250K a month",
      posted: "Posted 2 days ago",
      isSaved: true,
    });
  });

  it("gives one amount when the lowest and highest pay are the same", () => {
    const amount = { amountCents: 6_050_000, currency: "KES" };
    expect(row({ salaryRange: { min: amount, max: amount } }).pay).toBe("KES 60.5K a month");
    expect(row({ salaryRange: null }).pay).toBeNull();
  });

  it("leaves out a kind this site doesn't know", () => {
    expect(row({ workMode: "SOMETHING_NEW" }).kind).toBe("Full-time");
  });

  it.each([
    ["OPEN", null, false],
    ["OPEN", "2027-01-21T00:00:00Z", false],
    ["OPEN", "2027-01-20T00:00:00Z", true],
    ["CLOSED", null, true],
  ])("%s until %s is closed: %s", (status, closesAt, isClosed) => {
    expect(row({ status, closesAt }).isClosed).toBe(isClosed);
  });

  it("only links to a secure address", () => {
    expect(details().apply?.host).toBe("kasha.example.com");
    expect(details({ applyUrl: "javascript:alert(1)" }).apply).toBeNull();
    expect(details({ applyUrl: "http://kasha.example.com" }).apply).toBeNull();
  });

  it("leads to other jobs about the same topic", () => {
    expect(details().similarPath).toBe("/jobs?topic=top_compose");
    expect(details({ topicIds: [] }).similarPath).toBe("/jobs");
  });
});

describe("The search in the address", () => {
  it("comes back the same", () => {
    const path = "/jobs?q=kmp&where=remote&type=contract&topic=top_kmp&saved=1";
    expect(searchPath(readSearch(new URL(path, "https://site.test").searchParams))).toBe(path);
  });

  it("ignores what it doesn't know", () => {
    expect(searchPath(readSearch(new URLSearchParams("where=moon&type=x&q=+")))).toBe("/jobs");
  });
});
