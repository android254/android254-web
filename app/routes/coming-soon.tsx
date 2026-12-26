import { useLocation } from "react-router";
import { Message } from "~/ui/message";
import { pageMeta } from "~/core/meta";
import { plannedPages } from "~/shell/navigation";

function titleFor(pathname: string) {
  return plannedPages[pathname.replace(/\/$/, "")] ?? "Coming soon";
}

export function meta({ location }: { location: { pathname: string } }) {
  return [
    ...pageMeta(titleFor(location.pathname), "This page is on its way."),
    { name: "robots", content: "noindex" },
  ];
}

export default function ComingSoon() {
  const { pathname } = useLocation();
  return (
    <Message overline="Coming soon" title={titleFor(pathname)}>
      We&rsquo;re still building this page. Check back soon.
    </Message>
  );
}
