import { describe, expect, it } from "vitest";
import {
  answersOf,
  copyOf,
  isMeetupChanged,
  readMeetup,
  toEventForm,
} from "~/features/organise/meetup-answers";
import { event, filledForm } from "./organise-data";

const send = (changes = {}) => toEventForm(readMeetup(filledForm(changes)));
const errorsOf = (changes = {}) => {
  const checked = send(changes);
  return checked.ok ? {} : checked.errors;
};

describe("a meetup's answers", () => {
  it("reads times as Nairobi's", () => {
    expect(send()).toEqual({
      ok: true,
      form: {
        title: "Compose night",
        description: "An evening of Compose.",
        chapterId: "chp_nairobi",
        startsAt: "2099-02-20T06:00:00.000Z",
        endsAt: "2099-02-20T10:00:00.000Z",
        doorsOpenAt: "2099-02-20T05:30:00.000Z",
        locationType: "IN_PERSON",
        venueId: "ven_ihub",
        newVenue: null,
        joinUrl: null,
        wifi: { network: "", password: "" },
        capacity: 80,
        topicIds: ["top_compose"],
        organiserIds: ["amani"],
      },
    });
  });

  it("sends a new venue in place of a saved one", () => {
    const venue = { venueId: "new", venueName: "KICC", venueAddress: "Harambee Avenue" };
    expect(send(venue)).toMatchObject({
      form: { venueId: null, newVenue: { name: "KICC", address: "Harambee Avenue" } },
    });
  });

  it("takes Wi-Fi for this meetup only with both its name and password", () => {
    const wifi = { wifiNetwork: "Meetup", wifiPassword: "karibu254" };
    expect(send(wifi)).toMatchObject({
      form: { wifi: { network: "Meetup", password: "karibu254" } },
    });
    expect(errorsOf({ ...wifi, wifiNetwork: "" })).toHaveProperty("wifiNetwork");
    expect(errorsOf({ ...wifi, wifiPassword: "" })).toHaveProperty("wifiPassword");
  });

  it("leaves the last venue's Wi-Fi behind when the venue changes", () => {
    const saved = {
      wifiNetwork: "iHub",
      wifiPassword: "karibu254",
      wifiNetworkBefore: "iHub",
      wifiPasswordBefore: "karibu254",
      venueIdBefore: "ven_ihub",
    };
    const wifiOf = (changes: object) => {
      const checked = send({ ...saved, ...changes });
      return checked.ok ? checked.form.wifi : checked.errors;
    };
    const own = { network: "iHub", password: "karibu254" };
    expect(wifiOf({})).toEqual(own);
    expect(wifiOf({ venueId: "ven_other" })).toEqual({ network: "", password: "" });
    expect(wifiOf({ venueId: "ven_other", wifiNetwork: "New" })).toEqual({
      ...own,
      network: "New",
    });
  });

  it("leaves the venue out of an online one", () => {
    expect(
      send({ place: "ONLINE", joinUrl: "https://meet.example/a", capacity: "" }),
    ).toMatchObject({
      form: {
        locationType: "ONLINE",
        venueId: null,
        joinUrl: "https://meet.example/a",
        capacity: null,
      },
    });
  });

  it.each([
    ["title", { title: "Hi" }],
    ["description", { description: " " }],
    ["date", { date: "" }],
    ["start", { start: "" }],
    ["end", { end: "09:00" }],
    ["doors", { doors: "09:30" }],
    ["capacity", { capacity: "0" }],
    ["venueId", { venueId: "" }],
    ["venueAddress", { venueId: "new", venueName: "KICC" }],
    ["joinUrl", { place: "ONLINE", joinUrl: "http://meet.example" }],
    ["topicIds", { topicIds: Array.from({ length: 11 }, (_, index) => `top_${index}`) }],
  ])("explains a problem with %s", (field, changes) => {
    expect(Object.keys(errorsOf(changes))).toEqual([field]);
  });

  it("only counts as changed when something differs", () => {
    const saved = { ...answersOf(event()), organiserIds: ["amani"] };
    expect(isMeetupChanged(saved, filledForm())).toBe(false);
    expect(isMeetupChanged(saved, filledForm({ title: "Compose day" }))).toBe(true);
    expect(isMeetupChanged(saved, filledForm({ removePoster: "on" }))).toBe(true);
    const poster = new File(["picture"], "poster.jpg", { type: "image/jpeg" });
    expect(isMeetupChanged(saved, filledForm({ poster }))).toBe(true);
  });

  it("copies everything but the date", () => {
    expect(copyOf(event())).toEqual({ ...answersOf(event()), date: "" });
  });
});
