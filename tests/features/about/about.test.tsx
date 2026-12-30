import { cleanup, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { legalDetails } from "~/features/legal/details";
import About from "~/routes/about";

afterEach(cleanup);

async function renderAbout(playStoreUrl: string | null = null) {
  const Stub = createRoutesStub([
    {
      path: "/about",
      Component: About,
      loader: () => ({ playStoreUrl, meetup: null, rsvp: null }),
    },
  ]);
  render(<Stub initialEntries={["/about"]} />);
  await screen.findByRole("heading", { level: 1 });
}

describe("About us", () => {
  it("says who we are", async () => {
    await renderAbout();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "East Africa’s home for Android and Kotlin developers",
    );
    expect(screen.getByText(/volunteer-run community/)).toBeTruthy();
  });

  it("shows each community number with what it counts", async () => {
    await renderAbout();
    const section = screen.getByRole("region", { name: "Our community in numbers" });
    const items = within(section).getAllByRole("listitem");
    expect(items.map((item) => [...item.children].map((part) => part.textContent))).toEqual([
      ["4,000+", "developers in the community"],
      ["60+", "meetups since 2017"],
      ["250+", "talks by local speakers"],
    ]);
  });

  it("says what we do", async () => {
    await renderAbout();
    const section = screen.getByRole("region", { name: "Learn, build and share the stage" });
    const titles = within(section).getAllByRole("heading", { level: 3 });
    expect(titles.map((title) => title.textContent)).toEqual([
      "Monthly meetups",
      "Workshops & codelabs",
    ]);
    expect(within(section).getByText(/Last Saturday of every month in Nairobi/)).toBeTruthy();
    expect(within(section).getByText(/Hands-on Compose, KMP and testing labs/)).toBeTruthy();
    const links = within(section).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["See upcoming meetups", "/events"],
    ]);
  });

  it("asks for photos while there are none", async () => {
    await renderAbout();
    const section = screen.getByRole("region", { name: "From our meetups" });
    expect(
      within(section).getByRole("heading", { level: 3, name: "Photos are on their way" }),
    ).toBeTruthy();
    const link = within(section).getByRole("link", { name: "Share your photos" });
    expect(link.getAttribute("href")).toBe(
      `mailto:${legalDetails.contactEmail}?subject=Meetup%20photos`,
    );
  });

  it("links each way to get involved to its page", async () => {
    await renderAbout();
    const section = screen.getByRole("region", {
      name: "There’s a seat, a stage or a role for you",
    });
    const links = within(section).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Submit a talk", "/speak"],
      ["Sponsor us", "/sponsor"],
      ["Make a gift", "/donate"],
    ]);
    expect(within(section).getByText(/in front of 4,000\+ developers/)).toBeTruthy();
  });

  it("links to the code of conduct", async () => {
    await renderAbout();
    const link = screen.getByRole("link", { name: "Read the code of conduct" });
    expect(link.getAttribute("href")).toBe("/code-of-conduct");
  });

  it("gives the same contact address as the legal pages", async () => {
    await renderAbout();
    const section = screen.getByRole("region", { name: "Talk to a human" });
    const link = within(section).getByRole("link", { name: /General/ });
    expect(link.getAttribute("href")).toBe(`mailto:${legalDetails.contactEmail}`);
  });

  it("links to the Android app once it's in the store", async () => {
    await renderAbout("https://example.com/app");
    const link = screen.getByRole("link", { name: "Get the Android app" });
    expect(link.getAttribute("href")).toBe("https://example.com/app");
  });

  it("shows both apps as coming soon until then", async () => {
    await renderAbout();
    expect(screen.queryByRole("link", { name: "Get the Android app" })).toBeNull();
    expect(screen.getAllByText("Coming soon")).toHaveLength(2);
  });
});
