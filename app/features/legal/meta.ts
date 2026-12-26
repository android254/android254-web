import { pageMeta } from "~/core/meta";
import { isDraft, legalDetails } from "./details";

export function legalMeta(title: string, description: string, details = legalDetails) {
  const meta = pageMeta(title, description);
  return isDraft(details) ? [...meta, { name: "robots", content: "noindex" }] : meta;
}
