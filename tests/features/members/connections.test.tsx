import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { ConnectionActions } from "~/features/members/connection-actions";
import {
  readNote,
  toConnection,
  toRequestRow,
  type ApiConnectionState,
  type Connection,
  type MemberResult,
} from "~/features/members/connections";
import { ConnectionsPage } from "~/features/members/connections-page";
import { toDetails } from "~/features/members/members";
import { topics } from "../profile/profile-data";
import { member, viewer } from "./members-data";

afterEach(cleanup);

const now = new Date("2027-01-20T11:30:00Z");
const request = toRequestRow(
  { member: member(), note: "Saw your Ktor talk.", sentAt: "2027-01-20T09:30:00Z" },
  viewer,
  topics,
  now,
);

type Sent = Record<string, unknown>;

// Closed popovers are hidden, and jsdom doesn't open them.
const button = (name: string) => screen.getByRole("button", { name, hidden: true });

function openActions(
  connection: Connection | null,
  {
    tags = [],
    result,
    answer = () => new Promise<never>(() => {}),
    next = connection,
  }: {
    tags?: { id: string; label: string }[];
    result?: MemberResult;
    answer?: (sent: Sent) => unknown;
    // What's between them after the answer.
    next?: Connection | null;
  } = {},
) {
  const sent: Sent[] = [];
  let current = connection;
  const details = { ...toDetails(member(), viewer, topics, null), tags };
  const Stub = createRoutesStub([
    {
      path: "/",
      loader: () => ({ connection: current }),
      Component: ({ loaderData }) => (
        <ConnectionActions
          member={details}
          connection={(loaderData as { connection: Connection | null }).connection}
          result={result}
        />
      ),
    },
    {
      path: "/members/:id",
      action: async ({ request: form }) => {
        const fields = Object.fromEntries(await form.formData());
        sent.push(fields);
        const answered = await answer(fields);
        current = next;
        return answered;
      },
    },
  ]);
  render(<Stub />);
  return sent;
}

describe("Connecting with a member", () => {
  it.each<[ApiConnectionState | { type: "SOMETHING_NEW" }, Connection]>([
    [{ type: "NOT_CONNECTED" }, { type: "none" }],
    [{ type: "CONNECTED" }, { type: "connected" }],
    [{ type: "REQUEST_SENT" }, { type: "sent" }],
    [
      { type: "REQUEST_RECEIVED", request: { member: member(), note: "Hi", sentAt: "" } },
      { type: "received", note: "Hi" },
    ],
    [{ type: "SOMETHING_NEW" }, { type: "none" }],
  ])("understands %o", (state, expected) => {
    expect(toConnection(state as ApiConnectionState)).toEqual(expected);
  });

  it("counts a line break in a note once, and ignores a blank one", () => {
    const form = new FormData();
    form.set("note", "One\r\nTwo");
    expect(readNote(form)).toBe("One\nTwo");
    form.set("note", "  ");
    expect(readNote(form)).toBeNull();
  });

  it("sends a request with a note only once, then says it's sent", async () => {
    let finish: (result: MemberResult) => void = () => {};
    const sent = openActions(
      { type: "none" },
      { answer: () => new Promise((resolve) => (finish = resolve)), next: { type: "sent" } },
    );
    await screen.findByRole("button", { name: "Connect" });
    fireEvent.change(screen.getByLabelText("Add a note (optional)"), { target: { value: "Hi" } });
    fireEvent.click(button("Send request"));
    await waitFor(() => expect(button("Send request").getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(button("Send request"));
    await waitFor(() => expect(sent).toEqual([{ note: "Hi", intent: "connect" }]));
    finish({ intent: "connect", done: true });
    await screen.findByText("Request sent");
  });

  it("asks for an idea when the member is open to collaborate", async () => {
    openActions({ type: "none" }, { tags: [{ id: "collaborate", label: "Open to collaborate" }] });
    expect(await screen.findByText(/tell Amani your idea/)).toBeTruthy();
    expect(screen.getByLabelText("Your idea (optional)")).toBeTruthy();
  });

  it("offers to undo an ignored request", async () => {
    const sent = openActions(
      { type: "received", note: "Hello" },
      { answer: ({ intent }) => ({ intent, done: true }), next: { type: "none" } },
    );
    expect(await screen.findByText("Hello")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ignore" }));
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(sent).toEqual([{ intent: "ignore" }, { intent: "restore" }]));
  });

  it("says what went wrong when a request is gone", async () => {
    openActions(
      { type: "received", note: null },
      { answer: () => ({ intent: "accept", problem: "gone" }), next: { type: "none" } },
    );
    fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
    expect(await screen.findByText(/It isn’t there any more/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Connect" })).toBeTruthy();
  });

  it("shows a problem outside the closed dialog without scripts", async () => {
    openActions({ type: "none" }, { result: { intent: "connect", problem: "failed" } });
    expect(await screen.findByText("That didn’t work")).toBeTruthy();
  });

  it("asks before withdrawing or removing", async () => {
    openActions({ type: "sent" });
    expect(await screen.findByText("Withdraw request?")).toBeTruthy();
    cleanup();
    openActions({ type: "connected" });
    expect(await screen.findByText("Remove connection?")).toBeTruthy();
  });
});

describe("Connections page", () => {
  function openPage(answer: (intent: string) => MemberResult) {
    const Stub = createRoutesStub([
      {
        path: "/",
        Component: () => {
          const [waiting] = useState([request]);
          return (
            <ConnectionsPage
              requests={{ received: answered ? [] : waiting, sentCount: 2 }}
              connections={[]}
              isFirstPage
              nextPath={null}
            />
          );
        },
        loader: () => null,
      },
      {
        path: "/members/:id",
        action: async ({ request: form }) => {
          const intent = String((await form.formData()).get("intent"));
          answered = intent !== "restore";
          return answer(intent);
        },
      },
    ]);
    let answered = false;
    render(<Stub />);
  }
  const done = (intent: string) => ({ intent, done: true }) as MemberResult;

  it("shows who asked, their note, and how many were sent", async () => {
    openPage(done);
    const link = await screen.findByRole("link", { name: "Amani Kimani" });
    expect(link.getAttribute("href")).toBe("/members/m1");
    expect(screen.getByText("Saw your Ktor talk.")).toBeTruthy();
    expect(screen.getByText("2 hours ago")).toBeTruthy();
    expect(screen.getByText("You’ve sent 2 requests that aren’t accepted yet.")).toBeTruthy();
  });

  it("says when they're connected", async () => {
    openPage(done);
    fireEvent.click(await screen.findByRole("button", { name: /^Accept/ }));
    expect(await screen.findByText("You and Amani are now connected.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps an ignored request there, so it can be undone", async () => {
    openPage(done);
    fireEvent.click(await screen.findByRole("button", { name: /^Ignore/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Undo/ }));
    expect(await screen.findByRole("button", { name: /^Accept/ })).toBeTruthy();
  });
});
