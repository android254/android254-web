import { describe, expect, it } from "vitest";
import { isPanelComplete, type PanelInvite, type PanelRole } from "~/features/speak/talk";
import { findErrors, readAnswers, stepOf } from "~/features/speak/talk-answers";
import { panelist, talk } from "./talk-api";

function form(...entries: [string, string][]) {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
}

describe("the pitch", () => {
  it("reads the title, format and tracks", () => {
    const sent = form(
      ["title", "  Zero-recomposition UI "],
      ["format", "WORKSHOP"],
      ["topic", "top_compose"],
      ["topic", "top_kmp"],
    );
    const answers = readAnswers("pitch", sent);
    expect(answers).toEqual({
      title: "Zero-recomposition UI",
      format: "WORKSHOP",
      topicIds: ["top_compose", "top_kmp"],
    });
    expect(findErrors("pitch", answers)).toEqual({});
  });

  it("needs a title and at least one track", () => {
    expect(findErrors("pitch", readAnswers("pitch", form(["title", "  "])))).toEqual({
      title: "Enter a talk title, up to 65 characters",
      topicIds: "Pick at least one track",
    });
  });

  it("takes a title of 65 characters and 3 tracks, and no more", () => {
    const topicIds = ["a", "b", "c"];
    expect(findErrors("pitch", { title: "x".repeat(65), topicIds })).toEqual({});
    expect(findErrors("pitch", { title: "x".repeat(66), topicIds: [...topicIds, "d"] })).toEqual({
      title: "Enter a talk title, up to 65 characters",
      topicIds: "Pick up to 3 tracks",
    });
  });
});

describe("the content", () => {
  it("saves one takeaway per line and leaves out empty ones", () => {
    const sent = form(
      ["abstract", "First\r\nSecond"],
      ["takeaway", " One "],
      ["takeaway", ""],
      ["takeaway", "Three"],
      ["level", "BEGINNER"],
    );
    const answers = readAnswers("content", sent);
    expect(answers).toEqual({
      abstract: "First\nSecond",
      outline: "One\nThree",
      level: "BEGINNER",
    });
    expect(findErrors("content", answers)).toEqual({});
  });

  it("needs an abstract, a takeaway and a level", () => {
    const answers = readAnswers("content", form(["level", "EXPERT"]));
    expect(findErrors("content", answers)).toEqual({
      abstract: "Write an abstract, up to 600 characters",
      outline: "Add at least one takeaway",
      level: "Choose an audience level",
    });
  });

  it("takes an abstract of 600 characters, and no more", () => {
    const rest = { outline: "One", level: "BEGINNER" };
    expect(findErrors("content", { ...rest, abstract: "x".repeat(600) })).toEqual({});
    expect(findErrors("content", { ...rest, abstract: "x".repeat(601) })).toHaveProperty(
      "abstract",
    );
  });
});

describe("the experience", () => {
  it.each([
    [
      [
        ["experience", "first"],
        ["priorSpeaking", "Old"],
      ],
      { isFirstTimeSpeaker: true, priorSpeaking: "" },
    ],
    [
      [
        ["experience", "before"],
        ["priorSpeaking", "Nairobi"],
      ],
      { isFirstTimeSpeaker: false, priorSpeaking: "Nairobi" },
    ],
    [[["priorSpeaking", ""]], {}],
  ] as [[string, string][], object][])("reads %j", (sent, expected) => {
    const answers = readAnswers("experience", form(...sent));
    expect(answers).toEqual(expected);
    expect(findErrors("experience", answers)).toEqual({});
  });
});

describe("the materials", () => {
  const links = (slides: string, repo: string) =>
    readAnswers("materials", form(["slides", slides], ["repo", repo]));

  it.each([
    ["", "", []],
    ["https://speakerdeck.com/me/talk", "", ["https://speakerdeck.com/me/talk"]],
    ["", "github.com/me/demo", ["", "https://github.com/me/demo"]],
  ])("keeps %j and %j in their places", (slides, repo, expected) => {
    const answers = links(slides, repo);
    expect(answers.materialLinks).toEqual(expected);
    expect(findErrors("materials", answers)).toEqual({});
  });

  it.each(["my slides", "javascript:alert(1)", "ftp://files.test/a"])("refuses %j", (link) => {
    expect(findErrors("materials", links(link, link))).toEqual({
      slides: "Enter a link that starts with http:// or https://",
      repo: "Enter a link that starts with http:// or https://",
    });
  });
});

it("knows which step asks for a field", () => {
  expect(["title", "topicIds", "outline", "panelists", null].map(stepOf)).toEqual([
    "pitch",
    "pitch",
    "content",
    "panel",
    undefined,
  ]);
});

describe("a panel", () => {
  const panel = (ownRole: PanelRole, ...panelists: PanelInvite[]) =>
    isPanelComplete(talk({ format: "PANEL", ownRole, panelists }));

  it("needs one moderator and two to four invited speakers", () => {
    const [guest, host] = [panelist(), panelist({ role: "MODERATOR", status: "ACCEPTED" })];
    expect(panel("MODERATOR", guest, guest)).toBe(true);
    expect(panel("PANELIST", guest, host)).toBe(true);
    expect(panel("MODERATOR", guest)).toBe(false);
    expect(panel("PANELIST", guest, guest)).toBe(false);
    expect(panel("MODERATOR", guest, host)).toBe(false);
    expect(panel("MODERATOR", guest, guest, guest, guest, guest)).toBe(false);
  });

  it("doesn't count people who said no or didn't answer in time", () => {
    const gone = [panelist({ status: "DECLINED" }), panelist({ status: "EXPIRED" })];
    expect(panel("MODERATOR", panelist(), ...gone)).toBe(false);
  });
});
