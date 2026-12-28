import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createRoutesStub, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { JobPage } from "~/features/jobs/job-page";
import { readSearch, toJobDetails, toJobRow, type Job } from "~/features/jobs/jobs";
import { JobsPage } from "~/features/jobs/jobs-page";
import { topics } from "../speak/talk-api";
import { job } from "./jobs-data";

afterEach(cleanup);

const now = new Date("2027-01-20T11:30:00Z");

function openList(address: string, props: Partial<ComponentProps<typeof JobsPage>> = {}) {
  function Page() {
    const { search } = useLocation();
    return (
      <>
        <JobsPage
          search={readSearch(new URLSearchParams(search))}
          jobs={[toJobRow(job(), [], now)]}
          totalCount={1}
          isFirstPage
          nextPath={null}
          topics={topics}
          member={{ followsTopics: true, requestCount: 2 }}
          {...props}
        />
        <output>{search}</output>
      </>
    );
  }
  const Stub = createRoutesStub([
    { path: "/jobs", Component: Page },
    { path: "/jobs/:id", action: () => ({ problem: "failed" }) },
  ]);
  render(<Stub initialEntries={[address]} />);
}

const openJob = (changes: Partial<Job> = {}) => {
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: () => (
        <JobPage job={toJobDetails(job(changes), [], topics, now)} back="/jobs?q=kmp" />
      ),
    },
  ]);
  render(<Stub />);
};

describe("Jobs page", () => {
  it("puts what was picked in the address, as soon as it's picked", async () => {
    openList("/jobs");
    fireEvent.change(screen.getByLabelText("Where"), { target: { value: "remote" } });
    await screen.findByText("?q=&where=remote&type=&topic=");
    expect(screen.getByRole("heading", { name: "Jobs that match" })).toBeTruthy();
  });

  it("empties the form when everything is shown again", async () => {
    openList("/jobs?q=kmp&type=contract&saved=1");
    fireEvent.click(screen.getByRole("link", { name: "Show all" }));
    await waitFor(() => expect(screen.getByLabelText("Type")).toHaveProperty("value", ""));
    expect(screen.getByLabelText<HTMLInputElement>("Title or company").value).toBe("");
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Saved" }).checked).toBe(false);
  });

  it("has the community's tabs and saved jobs for members only", () => {
    openList("/jobs");
    expect(screen.getByRole("link", { name: /^Connections 2/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Your topics" })).toBeTruthy();
    cleanup();
    openList("/jobs", { member: null });
    expect(screen.getByRole("heading", { level: 1, name: "Jobs" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Connections/ })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Saved" })).toBeNull();
  });

  it("goes back to not saved when saving failed", async () => {
    openList("/jobs");
    const save = screen.getByRole("button", { name: "Save Android engineer" });
    fireEvent.click(save);
    await waitFor(() => expect(save.getAttribute("aria-pressed")).toBe("true"));
    await screen.findByText("That didn’t work");
    expect(save.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("A job's page", () => {
  it("leads to the company's site, and back to the search", () => {
    openJob();
    expect(screen.getByRole("link", { name: "Apply" }).getAttribute("href")).toBe(
      "https://www.kasha.example.com/careers",
    );
    expect(screen.getByText("Opens kasha.example.com")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Jobs/ }).getAttribute("href")).toBe("/jobs?q=kmp");
  });

  it("can't be applied for once it's closed, but can still be saved", () => {
    openJob({ status: "CLOSED" });
    expect(screen.getByText("Applications closed")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Apply" })).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });
});
