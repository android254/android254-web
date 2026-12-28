import { pageMeta } from "~/core/meta";
import { CodeOfConduct } from "~/features/legal/code-of-conduct";

export function meta() {
  return pageMeta(
    "Code of conduct",
    "How we treat each other at Android254 events and online, and how to report a problem.",
  );
}

export default function CodeOfConductPage() {
  return <CodeOfConduct />;
}
