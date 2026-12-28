import { ButtonLink } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { StatusBadge } from "~/ui/status-badge";
import styles from "./get-app.module.css";

function ComingSoonPill({ label }: { label: string }) {
  return (
    <p className={styles.comingSoon}>
      {label} <StatusBadge label="Coming soon" />
    </p>
  );
}

type AndroidAppProps = { playStoreUrl: string | null; emphasis: "filled" | "outlined" };

export function AndroidApp({ playStoreUrl, emphasis }: AndroidAppProps) {
  if (!playStoreUrl) {
    return <ComingSoonPill label="Android app" />;
  }
  return (
    <ButtonLink to={playStoreUrl} emphasis={emphasis}>
      <Icon name="googlePlay" />
      Get the Android app
    </ButtonLink>
  );
}

export function BothApps({ playStoreUrl }: { playStoreUrl: string | null }) {
  return (
    <>
      <AndroidApp playStoreUrl={playStoreUrl} emphasis="outlined" />
      <IosApp />
    </>
  );
}

export function IosApp() {
  return <ComingSoonPill label="iPhone app" />;
}
