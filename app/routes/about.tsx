import type { Route } from "./+types/about";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { AboutHero } from "~/features/about/about-hero";
import { CommunityNumbers } from "~/features/about/community-numbers";
import { ConductAndContact } from "~/features/about/conduct-and-contact";
import { GetInvolved } from "~/features/about/get-involved";
import { loadNextMeetup } from "~/features/meetup/next-meetup.server";
import { OrganisersAndPartners } from "~/features/about/organisers-and-partners";
import { organisers, partners } from "~/features/about/people";
import { PhotoGallery } from "~/features/about/photo-gallery";
import { WhatWeDo } from "~/features/about/what-we-do";
import { legalDetails } from "~/features/legal/details";
import { AndroidApp, IosApp } from "~/shell/get-app";

export function meta() {
  return pageMeta(
    "About us",
    "Who runs Android254, East Africa's volunteer-run Android and Kotlin community, and how to join in.",
  );
}

export async function loader({ context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  return { playStoreUrl: config.playStoreUrl, meetup: await loadNextMeetup(config) };
}

export default function About({ loaderData: { playStoreUrl, meetup } }: Route.ComponentProps) {
  return (
    <>
      <AboutHero
        meetup={meetup}
        actions={
          <>
            <AndroidApp playStoreUrl={playStoreUrl} emphasis="outlined" />
            <IosApp />
          </>
        }
      />
      <CommunityNumbers />
      <WhatWeDo />
      <PhotoGallery contactEmail={legalDetails.contactEmail} />
      <GetInvolved />
      <ConductAndContact contactEmail={legalDetails.contactEmail} />
      <OrganisersAndPartners organisers={organisers} partners={partners} />
    </>
  );
}
