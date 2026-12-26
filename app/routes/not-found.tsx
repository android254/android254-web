import { data } from "react-router";
import { NotFoundMessage } from "~/components/message";
import { pageMeta } from "~/lib/meta";

export function loader() {
  return data(null, { status: 404 });
}

export function meta() {
  return pageMeta("Page not found", "We couldn't find that page.");
}

export default function NotFound() {
  return <NotFoundMessage />;
}
