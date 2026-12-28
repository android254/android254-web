import { index, route, type RouteConfig } from "@react-router/dev/routes";
import { plannedPages } from "./shell/navigation";

export default [
  index("routes/home.tsx"),
  route("about", "routes/about.tsx"),
  route("events", "routes/events.tsx"),
  route("events/:id", "routes/event.tsx"),
  route("notifications", "routes/notifications.tsx"),
  route("sponsor", "routes/sponsor.tsx"),
  route("speak", "routes/speak.tsx"),
  route("speak/talks", "routes/my-talks.tsx"),
  route("speak/save", "routes/save-talk.ts"),
  route("speak/submitted", "routes/talk-submitted.tsx"),
  route("speak/:step", "routes/talk-form.tsx"),
  route("profile", "routes/profile.tsx"),
  route("profile/edit", "routes/edit-profile.tsx"),
  route("profile/photo", "routes/profile-photo.ts"),
  route("profile/settings", "routes/settings.tsx"),
  route("profile/topics", "routes/edit-topics.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route("terms", "routes/terms.tsx"),
  route("delete-account", "routes/delete-account.tsx"),
  route("code-of-conduct", "routes/code-of-conduct.tsx"),
  route("sign-in", "routes/sign-in.tsx"),
  route("auth/github", "routes/auth/github.tsx"),
  route("auth/callback", "routes/auth/callback.tsx"),
  route("auth/sign-out", "routes/auth/sign-out.tsx"),
  ...Object.keys(plannedPages).map((path) =>
    route(path, "routes/coming-soon.tsx", { id: `coming-soon${path}` }),
  ),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
