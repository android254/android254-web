import type { ApiResult } from "~/core/api.server";
import type { Topic } from "./topics";

const TEN_MINUTES_MILLIS = 600_000;
let topicsCache: { topics: Topic[]; until: number } | null = null;

// The same for everyone and rarely changed, so the form doesn't wait for them each time.
export async function sharedTopics(
  load: () => Promise<ApiResult<{ items: Topic[] }>>,
): Promise<ApiResult<Topic[]>> {
  if (topicsCache && topicsCache.until > Date.now()) return { ok: true, value: topicsCache.topics };
  const loaded = await load();
  if (!loaded.ok) return loaded;
  topicsCache = { topics: loaded.value.items, until: Date.now() + TEN_MINUTES_MILLIS };
  return { ok: true, value: topicsCache.topics };
}
