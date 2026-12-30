import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createRoutesStub, data } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { UpdateList } from "~/features/updates/update-list";
import { WriteUpdatePage } from "~/features/updates/write-update-page";

afterEach(cleanup);

const update = (id: string) => ({ id, text: `Update ${id}`, sent: "Today, 9:14 AM" });
const page = (changes = {}) => (
  <WriteUpdatePage
    meetup={{ id: "evt", title: "Compose night" }}
    canSend
    canRun
    audienceCount={42}
    updates={[update("1")]}
    draftKey="key"
    notified={null}
    {...changes}
  />
);
const sent: FormData[] = [];
function open(element: ReactNode) {
  sent.length = 0;
  const action = async ({ request }: { request: Request }) => {
    sent.push(await request.formData());
    return data(null, 503);
  };
  const Stub = createRoutesStub([{ path: "*", Component: () => element, action }]);
  render(<Stub />);
}
// The dialog is hidden until the browser opens it, which jsdom doesn't.
const button = (name: string) => screen.getByRole("button", { name, hidden: true });

describe("Writing an update", () => {
  it("says how many people it goes to before sending", async () => {
    open(page());
    expect(button("Send update").hasAttribute("disabled")).toBe(true);
    const text = "We’ve moved to Hall B";
    fireEvent.input(screen.getByLabelText("Your update (required)"), { target: { value: text } });
    expect(button("Send update").hasAttribute("disabled")).toBe(false);
    expect(screen.getByText(/^42 people who are going get a notification/)).toBeTruthy();
    fireEvent.click(button("Send it"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(Object.fromEntries(sent[0] ?? [])).toEqual({ draftKey: "key", text });
  });

  it("says when nobody is told", () => {
    open(page({ audienceCount: 0 }));
    expect(screen.getByText(/^Nobody else is going yet/)).toBeTruthy();
  });

  it("only lists them for someone who can't send one", () => {
    open(page({ canSend: false, canRun: false }));
    expect(screen.queryByLabelText("Your update (required)")).toBeNull();
    expect(screen.getByText(/Edit the meetup and save it to add yourself/)).toBeTruthy();
    expect(screen.getByText("Update 1")).toBeTruthy();
  });

  it("says how many were told", () => {
    open(page({ notified: 1 }));
    expect(screen.getByText("Sent to 1 person.")).toBeTruthy();
  });
});

describe("The list", () => {
  it("folds the older ones away", () => {
    render(<UpdateList updates={["1", "2", "3", "4", "5"].map(update)} />);
    expect(screen.getByText("2 older updates")).toBeTruthy();
    expect(screen.getByText("Update 3").closest("details")).toBeNull();
    expect(screen.getByText("Update 4").closest("details")?.open).toBe(false);
  });
});
