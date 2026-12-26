import { TermsOfService } from "~/features/legal/terms-of-service";
import { legalMeta } from "~/features/legal/meta";

export function meta() {
  return legalMeta(
    "Terms of service",
    "The rules for using the Android254 app and website and coming to our events.",
  );
}

export default function Terms() {
  return <TermsOfService />;
}
