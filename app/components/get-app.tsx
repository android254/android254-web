import { Icon } from "./icon";

function ComingSoonPill({ label }: { label: string }) {
  return (
    <p className="coming-soon">
      {label} <span className="badge">Coming soon</span>
    </p>
  );
}

type AndroidAppProps = { playStoreUrl: string | null; emphasis: "filled" | "outlined" };

export function AndroidApp({ playStoreUrl, emphasis }: AndroidAppProps) {
  if (!playStoreUrl) {
    return <ComingSoonPill label="Android app" />;
  }
  return (
    <a className={`button button-${emphasis}`} href={playStoreUrl}>
      <Icon name="googlePlay" />
      Get the Android app
    </a>
  );
}

export function IosApp() {
  return <ComingSoonPill label="iPhone app" />;
}
