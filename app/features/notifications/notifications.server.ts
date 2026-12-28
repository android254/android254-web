import { openApi } from "~/core/api.server";
import type { SiteConfig } from "~/core/config.server";
import type { Notification } from "./notifications";

const PAGE_SIZE = "30";

type Page = { items: Notification[]; nextCursor: string | null };

// Return `headers` with the response, or refreshed sessions are lost.
export function openNotifications(request: Request, config: SiteConfig) {
  const { headers, call } = openApi(request, config);
  return {
    headers,
    list: (cursor: string | null) =>
      call<Page>(
        `me/notifications?${new URLSearchParams({ limit: PAGE_SIZE, ...(cursor && { cursor }) })}`,
      ),
    markRead: (id: string) =>
      call<null>(`me/notifications/${encodeURIComponent(id)}/read`, { method: "POST" }),
    markAllRead: () => call<null>("me/notifications/read-all", { method: "POST" }),
  };
}
