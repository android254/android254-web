import { data } from "react-router";
import type { Route } from "./+types/about";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { AboutHero } from "~/features/about/about-hero";
import { CommunityNumbers } from "~/features/about/community-numbers";
import { ConductAndContact } from "~/features/about/conduct-and-contact";
import { GetInvolved } from "~/features/about/get-involved";
import { loadNextMeetup } from "~/features/meetup/meetups.server";
import { openRsvps } from "~/features/meetup/rsvps.server";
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

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const { headers, ...rsvps } = openRsvps(request, config);
  const meetup = await loadNextMeetup(config);
  const rsvp = meetup && (await rsvps.mine(meetup.id));
  return data({ playStoreUrl: config.playStoreUrl, meetup, rsvp }, { headers });
}

export default function About({
  loaderData: { playStoreUrl, meetup, rsvp },
}: Route.ComponentProps) {
  return (
    <>
      <AboutHero
        meetup={meetup}
        rsvp={rsvp}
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
