import type { BadgeRole } from "~/ui/meetup-badge";

export type SignInContent = {
  roles: readonly [BadgeRole, ...BadgeRole[]];
  title: string | { greeting: string; names: readonly [string, string] };
  intro: string;
};

const everyone: SignInContent = {
  roles: ["Member", "Speaker", "Sponsor", "Supporter"],
  title: { greeting: "Karibu", names: ["Android254", "KotlinKenya"] },
  intro: "East Africa’s Android and Kotlin community. Meet up, learn together and share the stage.",
};

const forms: Record<string, SignInContent> = {
  "/speak": {
    roles: ["Speaker"],
    title: "Sign in to submit a talk",
    intro: "Use the same GitHub account as in the app, so all your talks stay together.",
  },
  "/sponsor": {
    roles: ["Sponsor"],
    title: "Sign in to sponsor a meetup",
    intro: "Tell us how your company would like to help, and we’ll get back to you.",
  },
  "/donate": {
    roles: ["Supporter"],
    title: "Sign in to make a gift",
    intro: "Your gift supports the people who build with Android and Kotlin in East Africa.",
  },
};

export function signInContentFor(returnTo: string): SignInContent {
  const section = `/${returnTo.split(/[/?#]/)[1] ?? ""}`;
  return forms[section] ?? everyone;
}
