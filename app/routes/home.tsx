import { useRouteLoaderData } from "react-router";
import type { Route } from "./+types/home";
import { configContext } from "~/core/config.server";
import { pageMeta } from "~/core/meta";
import { HomePage } from "~/features/home/home-page";
import { loadNextMeetup } from "~/features/meetup/next-meetup.server";
import type { loader as rootLoader } from "~/root";

export function meta() {
  return pageMeta(
    "Android254",
    "East Africa's Android and Kotlin community. Free monthly meetups in Nairobi, Kampala and beyond.",
  );
}

export async function loader({ context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  return { playStoreUrl: config.playStoreUrl, meetup: await loadNextMeetup(config) };
}

export default function Home({ loaderData: { meetup, playStoreUrl } }: Route.ComponentProps) {
  const root = useRouteLoaderData<typeof rootLoader>("root");
  return <HomePage meetup={meetup} signedIn={Boolean(root?.viewer)} playStoreUrl={playStoreUrl} />;
}
