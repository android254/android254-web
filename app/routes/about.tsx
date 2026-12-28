import type { Route } from "./+types/about";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { AboutHero } from "~/features/about/about-hero";
import { CommunityNumbers } from "~/features/about/community-numbers";
import { WhatWeDo } from "~/features/about/what-we-do";
import { AndroidApp, IosApp } from "~/shell/get-app";

export function meta() {
  return pageMeta(
    "About us",
    "Who runs Android254, East Africa's volunteer-run Android and Kotlin community, and how to join in.",
  );
}

export function loader({ context }: Route.LoaderArgs) {
  return { playStoreUrl: context.get(configContext).playStoreUrl };
}

export default function About({ loaderData: { playStoreUrl } }: Route.ComponentProps) {
  return (
    <>
      <AboutHero
        actions={
          <>
            <AndroidApp playStoreUrl={playStoreUrl} emphasis="outlined" />
            <IosApp />
          </>
        }
      />
      <CommunityNumbers />
      <WhatWeDo />
    </>
  );
}
