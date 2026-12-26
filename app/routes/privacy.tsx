import { PrivacyPolicy } from "~/features/legal/privacy-policy";
import { legalMeta } from "~/features/legal/meta";

export function meta() {
  return legalMeta(
    "Privacy policy",
    "What the Android254 app and website collect, who can see it and the choices you have.",
  );
}

export default function Privacy() {
  return <PrivacyPolicy />;
}
