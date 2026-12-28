import { data, redirect } from "react-router";
import { configContext } from "~/core/config.server";
import type { PhotoResult } from "~/features/profile/edit-photo";
import { orFailed } from "~/features/profile/or-failed";
import { problemOf } from "~/features/profile/problems";
import { profilePath } from "~/features/profile/profile";
import { openProfile } from "~/features/profile/profile.server";
import type { Route } from "./+types/profile-photo";

export function loader() {
  return redirect(profilePath);
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const photo = form.get("photo");
  const { headers, ...profile } = openProfile(request, context.get(configContext));
  const answer = (result: PhotoResult, status = 200) =>
    data<PhotoResult>(result, { status, headers });

  if (form.get("intent") !== "github" && !(photo instanceof Blob)) {
    return answer({ problem: "failed" }, 422);
  }
  const saved = await (photo instanceof Blob ? profile.savePhoto(photo) : profile.githubPhoto());
  return saved.ok ? answer({ saved: true }) : answer({ problem: problemOf(saved.reason) }, 503);
}

export const clientAction = ({ serverAction }: Route.ClientActionArgs) => orFailed(serverAction());
