import { describe, expect, it } from "vitest";
import {
  readSearch,
  searchPath,
  topicsLabel,
  toDetails,
  toRow,
  toTalkRow,
} from "~/features/members/members";
import { topics } from "../profile/profile-data";
import { member, viewer } from "./members-data";

describe("Members", () => {
  it("keeps a search in the address", () => {
    const search = readSearch(new URLSearchParams("q=+Compose+&show=mentor"));
    expect(search).toEqual({ query: "Compose", filter: "mentor" });
    expect(searchPath(search)).toBe("/members?q=Compose&show=mentor");
    expect(searchPath(search, "20")).toBe("/members?q=Compose&show=mentor&cursor=20");
  });

  it("shows everyone when the address has a filter that isn't one", () => {
    const search = readSearch(new URLSearchParams("show=admin"));
    expect(search.filter).toBe("everyone");
    expect(searchPath(search)).toBe("/members");
  });

  it("has only what the list shows, not the rest of the profile", () => {
    expect(toRow(member({ openToWork: true, location: "Kisumu" }), viewer, topics)).toEqual({
      id: "m1",
      name: "Amani Kimani",
      avatarUrl: null,
      about: "Staff mobile engineer · Kisumu",
      tags: [
        { id: "mentor", label: "Mentor" },
        { id: "work", label: "Open to work" },
      ],
      inCommon: ["Jetpack Compose", "Kotlin Multiplatform"],
      otherTopics: ["Ktor plugins"],
    });
  });

  it("splits the topics by whether the viewer follows them, and falls back to the chapter's city", () => {
    const details = toDetails(member(), viewer, topics, "Nairobi");
    expect(details.about).toBe("Staff mobile engineer · Nairobi");
    expect(details.inCommon).toEqual(["Jetpack Compose", "Kotlin Multiplatform"]);
    expect(details.otherTopics).toEqual(["Ktor plugins"]);
    expect(details).not.toHaveProperty("bio");
    expect(details).not.toHaveProperty("showInNetwork");
  });

  it("names the first two topics they share, or else follow", () => {
    const label = (inCommon: string[], otherTopics: string[]) =>
      topicsLabel({ inCommon, otherTopics });
    expect(label([], [])).toBeNull();
    expect(label(["Compose"], ["Room"])).toBe("1 shared topic · Compose");
    expect(label(["Compose", "KMP", "Ktor"], [])).toBe("3 shared topics · Compose, KMP");
    expect(label([], ["Compose", "KMP"])).toBe("Follows Compose, KMP");
    expect(label([], ["Compose", "KMP", "Ktor"])).toBe("Follows Compose, KMP and 1 more");
  });

  it("says whether a talk is coming up, in Nairobi's time", () => {
    const talk = {
      sessionId: "s1",
      eventId: "e1",
      title: "Compose in production",
      eventTitle: "January meetup",
      startsAt: "2027-01-23T22:00:00Z",
      minutes: 45,
    };
    const upcoming = toTalkRow(talk, new Date("2027-01-01T00:00:00Z"));
    expect([upcoming.when, upcoming.about]).toEqual([
      "Upcoming · Jan 24",
      "January meetup · 45 min",
    ]);
    expect(toTalkRow(talk, new Date("2027-02-01T00:00:00Z")).when).toBe("Past · Jan 2027");
  });
});
