import { describe, expect, it } from "vitest";
import {
  answersOf,
  isChanged,
  readProfile,
  readVisibility,
  toUpdate,
  toVisibilityUpdate,
} from "~/features/profile/profile-answers";
import { linkText, linkUrls } from "~/features/profile/profile-links";
import {
  addTopic,
  isTopicsChanged,
  newTopicsIn,
  toTopicsUpdate,
} from "~/features/profile/topic-answers";
import { profile, topics } from "./profile-data";

describe("saving a profile", () => {
  it("sends back what the form doesn't ask for", () => {
    const answers = { ...answersOf(profile), displayName: "Zawadi O." };
    const { update, errors } = toUpdate(profile, answers);
    expect(errors).toEqual({});
    expect(update).toMatchObject({
      displayName: "Zawadi O.",
      bio: profile.bio,
      links: profile.links,
    });
  });

  it("changes, adds and removes only the links that were edited", () => {
    const answers = { ...answersOf(profile), linkedin: "", x: "zawadi", website: "zawadi.dev" };
    expect(toUpdate(profile, answers).update.links).toEqual([
      { type: "GITHUB", url: "https://github.com/zawadi" },
      { type: "X", url: "https://x.com/zawadi" },
      { type: "WEBSITE", url: "https://zawadi.dev" },
    ]);
  });

  it("keeps a saved link that doesn't follow the rules, until it's changed", () => {
    const links = [{ type: "LINKEDIN", url: "https://linkedin.com/company/x" } as const];
    const saved = { ...profile, links };
    expect(toUpdate(saved, answersOf(saved))).toMatchObject({ update: { links }, errors: {} });
  });

  it("explains each field that's wrong", () => {
    const wrong = { displayName: "", linkedin: "nope", x: "not a handle", website: "nope" };
    const { errors } = toUpdate(profile, { ...answersOf(profile), ...wrong });
    expect(errors).toEqual({
      displayName: "Enter your name",
      linkedin: "Enter a LinkedIn profile link, like linkedin.com/in/name",
      x: "Enter an X handle, like @name",
      website: "Enter a web address, like example.com",
    });
  });

  it("reads empty text as nothing, and leaves the switches alone", () => {
    const form = new FormData();
    form.set("displayName", " Zawadi ");
    expect(toUpdate(profile, readProfile(form)).update).toMatchObject({
      displayName: "Zawadi",
      headline: null,
      location: null,
      showInNetwork: true,
      acceptsMentees: true,
    });
  });

  it("changes only the switches, and reads one that's missing as off", () => {
    const form = new FormData();
    form.set("openToWork", "on");
    const update = toVisibilityUpdate(profile, readVisibility(form));
    expect(update).toEqual({
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location,
      links: profile.links,
      showInNetwork: false,
      openToWork: true,
      openToCollaborate: false,
      acceptsMentees: false,
    });
  });

  it("knows when nothing really changed", () => {
    const saved = answersOf(profile);
    expect(isChanged(saved, { ...saved })).toBe(false);
    expect(isChanged(saved, { ...saved, location: "Mombasa" })).toBe(true);
  });

  it("knows when the topics really changed", () => {
    const form = new FormData();
    form.append("topic", "top_kmp");
    form.append("topic", "top_compose");
    form.set("newTopic", " ");
    expect(isTopicsChanged(["top_compose", "top_kmp"], form)).toBe(false);
    expect(isTopicsChanged(["top_compose"], form)).toBe(true);
    form.set("newTopic", "Wear tiles");
    expect(isTopicsChanged(["top_compose", "top_kmp"], form)).toBe(true);
  });
});

describe("profile links", () => {
  it.each([
    ["LINKEDIN", "ke.linkedin.com/in/zawadi/?trk=x", "https://www.linkedin.com/in/zawadi"],
    ["X", "https://twitter.com/zawadi", "https://x.com/zawadi"],
    ["X", "@zawadi", "https://x.com/zawadi"],
    ["WEBSITE", "http://zawadi.dev/blog", "http://zawadi.dev/blog"],
    ["WEBSITE", "javascript:alert(1)", null],
  ] as const)("%s %s", (type, text, url) => {
    expect(linkUrls[type](text)).toBe(url);
  });

  it("shows them without what everyone knows", () => {
    expect(linkText({ type: "X", url: "https://x.com/zawadi" })).toBe("@zawadi");
    expect(linkText({ type: "GITHUB", url: "https://www.github.com/zawadi/" })).toBe(
      "github.com/zawadi",
    );
  });
});

describe("adding a topic", () => {
  it("makes one that isn't listed, and saves it by name", () => {
    const added = addTopic("  Ktor   plugins ", [], topics);
    expect(added).toMatchObject({ topic: { name: "Ktor plugins", isCustom: true } });
    const ids = ["top_kmp", "topic" in added ? added.topic.id : ""];
    expect(toTopicsUpdate(ids)).toEqual({ topicIds: ["top_kmp"], newTopics: ["Ktor plugins"] });
  });

  it("picks a topic that's already listed", () => {
    expect(addTopic("JETPACK compose", [], topics)).toEqual({ topic: topics[0] });
  });

  it("explains a name it can't use", () => {
    expect(addTopic("", [], topics)).toEqual({ error: "Type a name for your topic" });
    expect(addTopic("x", [], topics)).toHaveProperty("error");
    expect(addTopic("!!", [], topics)).toHaveProperty("error");
  });

  it("stops at ten of someone's own, counting only the ticked ones", () => {
    const ids = Array.from({ length: 10 }, (_, index) => `new:Topic ${index}`);
    const listed = [...topics, ...newTopicsIn(ids)];
    expect(addTopic("One more", ids, listed)).toHaveProperty("error");
    expect(addTopic("One more", ids.slice(1), listed)).toHaveProperty("topic");
  });
});
