import { redirect } from "react-router";
import { openApi, type ApiResult } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import type { Talk } from "~/features/speak/talk";
import type { Topic } from "~/features/topics/topics";
import { sharedTopics } from "~/features/topics/topics.server";
import type { Activity } from "./activity";
import type { Profile, ProfileUpdate } from "./profile";
import type { BlockedMember, Chapter, NotificationSettings, NotificationsUpdate } from "./settings";

// Return `headers` with the response, or refreshed sessions are lost.
export function openProfile(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  return {
    headers,
    load: () => call<Profile>("me"),
    save: (update: ProfileUpdate) => call<Profile>("me", { method: "PUT", body: update }),
    saveTopics: (body: { topicIds: string[]; newTopics: string[] }) =>
      call<Profile>("me/topics", { method: "PUT", body }),
    savePhoto: (photo: Blob) => call<Profile>("me/photo", { method: "PUT", body: photo }),
    githubPhoto: () => call<Profile>("me/photo", { method: "DELETE" }),
    topics: (): Promise<ApiResult<Topic[]>> =>
      sharedTopics(() => call<{ items: Topic[] }>("topics")),
    activity: () => call<Activity>("me/activity"),
    chapters: () => call<{ items: Chapter[] }>("chapters"),
    saveChapter: (chapterId: string) =>
      call<Profile>("me/home-chapter", { method: "PUT", body: { chapterId } }),
    notifications: () => call<NotificationSettings>("me/notification-settings"),
    saveNotifications: (body: NotificationsUpdate) =>
      call<NotificationSettings>("me/notification-settings", { method: "PUT", body }),
    blocked: () => call<{ items: BlockedMember[] }>("me/blocks"),
    unblock: (id: string) => call(`me/blocks/${encodeURIComponent(id)}`, { method: "DELETE" }),
    talks: () => call<{ items: Talk[] }>("me/talk-submissions?limit=50"),
    signIn: (returnTo: string) =>
      redirect(`/sign-in?${new URLSearchParams({ returnTo })}`, { headers }),
  };
}
