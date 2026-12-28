import { startTransition, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/ui/button";
import { Switches } from "~/ui/switches";
import { problems, type Problem } from "./problems";
import { profilePath, visibilities, visibilityOf, type Profile, type Visibility } from "./profile";
import styles from "./visibility-settings.module.css";

export type VisibilityResult = { saved?: true; problem?: Problem };

type Settings = Record<Visibility, boolean>;
type VisibilitySettingsProps = {
  profile: Profile;
  // From a page that loads again without scripts.
  result?: VisibilityResult;
};

const TITLE = "How others see you";

// Each switch saves as soon as it's flipped.
export function VisibilitySettings({ profile, result: loaded }: VisibilitySettingsProps) {
  const fetcher = useFetcher<VisibilityResult>();
  const result = fetcher.data ?? loaded;
  // What the switches show while it's being saved. After that it's the profile again, so a switch
  // that couldn't be saved goes back.
  const [wanted, setWanted] = useState<Settings | null>(null);
  const latest = useRef<Settings | null>(null);
  const settings = wanted ?? visibilityOf(profile);

  // One save at a time: each one replaces the whole profile, so two at once could undo each other.
  const change = async (name: Visibility, checked: boolean) => {
    const isSaving = latest.current !== null;
    latest.current = { ...settings, ...latest.current, [name]: checked };
    setWanted(latest.current);
    if (isSaving) return;
    let sent: Settings | null = null;
    while (sent !== latest.current) {
      sent = latest.current;
      await fetcher.submit(toForm(sent), { method: "post", action: profilePath });
    }
    latest.current = null;
    // Together with the saved profile, which arrives in a transition.
    startTransition(() => setWanted(null));
  };

  return (
    <section>
      <div className={styles.heading}>
        <h2>{TITLE}</h2>
        <span className={styles.state} role="status">
          {wanted ? "Saving…" : result?.saved && "Saved"}
        </span>
      </div>
      <fetcher.Form method="post" action={profilePath}>
        <Switches
          label={TITLE}
          options={visibilities.map((option) => ({ ...option, checked: settings[option.name] }))}
          onChange={(name, checked) => void change(name, checked)}
        />
        <div className={styles.withoutScripts}>
          <Button type="submit" name="intent" value="save" emphasis="tonal">
            Save
          </Button>
        </div>
      </fetcher.Form>
      <div role="alert">{!wanted && result?.problem && problems[result.problem]}</div>
    </section>
  );
}

function toForm(settings: Settings) {
  return Object.fromEntries(
    visibilities.flatMap(({ name }) => (settings[name] ? [[name, "on"]] : [])),
  );
}
