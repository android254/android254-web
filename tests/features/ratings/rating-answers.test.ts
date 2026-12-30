import { describe, expect, it } from "vitest";
import {
  isEmptyRatings,
  isSameRatings,
  readRatings,
  savedRatings,
} from "~/features/ratings/rating-answers";
import { barsOf } from "~/features/ratings/ratings";
import { feedback, mine, rated } from "./ratings-data";

function formOf(fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

describe("the answers", () => {
  it("are what was picked and typed", () => {
    const form = formOf({
      "stars:ses_1": "5",
      "comment:ses_1": " Great\r\ndemo ",
      stars: "4",
      comment: "",
      firstMeetup: "yes",
    });
    expect(readRatings(form)).toEqual({
      stars: 4,
      comment: null,
      firstMeetup: true,
      sessions: [{ sessionId: "ses_1", stars: 5, comment: "Great\ndemo" }],
    });
  });

  it("leave out a talk without a rating, with its comment", () => {
    const form = formOf({ "stars:ses_1": "", "comment:ses_1": "Typed, then not rated" });
    expect(isEmptyRatings(readRatings(form))).toBe(true);
  });

  it.each(["0", "6", "2.5", "five"])("don't take %s as a rating", (stars) => {
    expect(readRatings(formOf({ stars, "stars:ses_1": stars }))).toMatchObject({
      stars: null,
      sessions: [],
    });
  });

  it("are the same as what's saved until one changes", () => {
    const fields = {
      "stars:ses_1": "5",
      "comment:ses_1": "Great demo",
      "comment:ses_2": "",
      stars: "4",
      comment: "More chairs",
      firstMeetup: "no",
    };
    const saved = savedRatings(rated);
    expect(isSameRatings(readRatings(formOf(fields)), saved)).toBe(true);
    expect(isSameRatings(readRatings(formOf({ ...fields, stars: "3" })), saved)).toBe(false);
    expect(isEmptyRatings(savedRatings(mine()))).toBe(true);
  });
});

describe("the bars", () => {
  it("put the two lowest answers together", () => {
    expect(barsOf(feedback()).map(({ count, percent }) => [count, percent])).toEqual([
      [40, 69],
      [13, 22],
      [4, 7],
      [1, 2],
    ]);
  });
});
