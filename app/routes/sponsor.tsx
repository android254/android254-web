import { pageMeta } from "~/core/meta";
import { legalDetails } from "~/features/legal/details";
import { SponsorPitch } from "~/features/sponsor/sponsor-pitch";

export function meta() {
  return pageMeta(
    "Sponsor a meetup",
    "Help keep East Africa's Android and Kotlin meetups free, and meet the people who build the region's apps.",
  );
}

export default function Sponsor() {
  return <SponsorPitch contactEmail={legalDetails.contactEmail} />;
}
