import { visibilities, type Profile, type ProfileUpdate, type Visibility } from "./profile";
import { linkTextOf, linkUrls } from "./profile-links";

export const NAME_MAX = 80;
export const ROLE_MAX = 120;
export const LOCATION_MAX = 80;

export type ProfileText = "displayName" | "headline" | "location" | "linkedin" | "x" | "website";
export type ProfileAnswers = Record<ProfileText, string> & Record<Visibility, boolean>;
export type ProfileErrors = Partial<Record<ProfileText, string>>;

const linkFields = [
  {
    field: "linkedin",
    type: "LINKEDIN",
    message: "Enter a LinkedIn profile link, like linkedin.com/in/name",
  },
  { field: "x", type: "X", message: "Enter an X handle, like @name" },
  { field: "website", type: "WEBSITE", message: "Enter a web address, like example.com" },
] as const;

export function answersOf(profile: Profile): ProfileAnswers {
  return {
    displayName: profile.displayName,
    headline: profile.headline ?? "",
    location: profile.location ?? "",
    linkedin: linkTextOf(profile.links, "LINKEDIN"),
    x: linkTextOf(profile.links, "X"),
    website: linkTextOf(profile.links, "WEBSITE"),
    showInNetwork: profile.showInNetwork,
    openToWork: profile.openToWork,
    openToCollaborate: profile.openToCollaborate,
    acceptsMentees: profile.acceptsMentees,
  };
}

export function readProfile(form: FormData): ProfileAnswers {
  const text = (name: ProfileText) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const flags = visibilities.map(({ name }) => [name, form.get(name) === "on"]);
  return {
    displayName: text("displayName"),
    headline: text("headline"),
    location: text("location"),
    linkedin: text("linkedin"),
    x: text("x"),
    website: text("website"),
    ...(Object.fromEntries(flags) as Record<Visibility, boolean>),
  };
}

// Saving replaces the whole profile, so everything the form doesn't ask for is sent back as it was.
export function toUpdate(
  saved: Profile,
  answers: ProfileAnswers,
): { update: ProfileUpdate; errors: ProfileErrors } {
  const errors: ProfileErrors = {};
  if (!answers.displayName) errors.displayName = "Enter your name";
  if (answers.displayName.length > NAME_MAX)
    errors.displayName = `Use up to ${NAME_MAX} characters`;
  if (answers.headline.length > ROLE_MAX) errors.headline = `Use up to ${ROLE_MAX} characters`;
  if (answers.location.length > LOCATION_MAX)
    errors.location = `Use up to ${LOCATION_MAX} characters`;

  let links = saved.links;
  const before = answersOf(saved);
  for (const { field, type, message } of linkFields) {
    const answer = answers[field];
    if (answer === before[field]) continue;
    const url = answer && linkUrls[type](answer);
    if (url === null) errors[field] = message;
    links = links.filter((link) => link.type !== type);
    if (url) links = [...links, { type, url }];
  }

  const update: ProfileUpdate = {
    displayName: answers.displayName,
    headline: answers.headline || null,
    bio: saved.bio,
    location: answers.location || null,
    links,
    showInNetwork: answers.showInNetwork,
    openToWork: answers.openToWork,
    openToCollaborate: answers.openToCollaborate,
    acceptsMentees: answers.acceptsMentees,
  };
  return { update, errors };
}
