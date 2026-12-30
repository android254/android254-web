import { startTransition, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { Switches } from "~/ui/switches";
import { AutosaveSection, type SaveResult } from "./autosave-section";

type SavedSwitchesProps<Name extends string> = {
  title: string;
  text?: string;
  action: string;
  group: string;
  options: readonly { name: Name; title: string; description: string }[];
  saved: Record<Name, boolean>;
  // From a page that loads again without scripts.
  result?: SaveResult;
};

// Each switch saves as soon as it's flipped.
export function SavedSwitches<Name extends string>(props: SavedSwitchesProps<Name>) {
  const { action, group, options, saved, result, ...heading } = props;
  const fetcher = useFetcher<SaveResult>();
  // What the switches show while it's being saved. After that it's what's saved again, so a switch
  // that couldn't be saved goes back.
  const [wanted, setWanted] = useState<Record<Name, boolean> | null>(null);
  const latest = useRef<Record<Name, boolean> | null>(null);
  const settings = wanted ?? saved;
  const shown = options.map(({ name }) => name).join(" ");

  // One save at a time: each one replaces every switch, so two at once could undo each other.
  const change = async (name: Name, checked: boolean) => {
    const isSaving = latest.current !== null;
    latest.current = { ...settings, ...latest.current, [name]: checked };
    setWanted(latest.current);
    if (isSaving) return;
    let sent: Record<Name, boolean> | null = null;
    while (sent !== latest.current) {
      sent = latest.current;
      const on = options
        .filter((option) => sent?.[option.name])
        .map((option) => [option.name, "on"]);
      await fetcher.submit({ group, shown, ...Object.fromEntries(on) }, { method: "post", action });
    }
    latest.current = null;
    // Together with the saved values, which arrive in a transition.
    startTransition(() => setWanted(null));
  };

  return (
    <AutosaveSection
      {...heading}
      action={action}
      group={group}
      fetcher={fetcher}
      saving={wanted !== null}
      result={fetcher.data ?? result}
    >
      <input type="hidden" name="shown" value={shown} />
      <Switches
        label={heading.title}
        options={options.map((option) => ({ ...option, checked: settings[option.name] }))}
        onChange={(name, checked) => void change(name, checked)}
      />
    </AutosaveSection>
  );
}
