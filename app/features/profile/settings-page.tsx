import { useEffect, useRef, type ReactNode } from "react";
import { Link, useFetcher } from "react-router";
import { BackLink } from "~/ui/back-link";
import { Chips } from "~/ui/chips";
import { InlineNote } from "~/ui/inline-note";
import { Section, Sections } from "~/ui/section";
import { TwoColumns } from "~/ui/two-columns";
import { AutosaveSection, type SaveResult } from "./autosave-section";
import { BlockedMembers } from "./blocked-members";
import { profilePath, type Profile } from "./profile";
import page from "./profile-page.module.css";
import { SavedSwitches } from "./saved-switches";
import {
  notificationOptions,
  settingsPath,
  type BlockedMember,
  type Chapter,
  type NotificationSettings,
  type SettingsGroup,
} from "./settings";

export type SettingsResult = SaveResult & { group?: SettingsGroup };

type SettingsPageProps = {
  profile: Profile;
  // Null when they couldn't be loaded.
  chapters: readonly Chapter[] | null;
  notifications: NotificationSettings | null;
  blocked: readonly BlockedMember[] | null;
  result?: SettingsResult;
  // These belong to the shell.
  theme: ReactNode;
  signOut: ReactNode;
};

export function SettingsPage(props: SettingsPageProps) {
  const { profile, chapters, notifications, blocked, result, theme, signOut } = props;
  const resultOf = (group: SettingsGroup) => (result?.group === group ? result : undefined);
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={profilePath}>Your profile</BackLink>
          <header>
            <h1 className={page.title}>Settings</h1>
            <p className={page.quiet}>
              Changes save by themselves. Who can find you is on{" "}
              <Link to={profilePath}>your profile</Link>.
            </p>
          </header>
        </>
      }
    >
      <Sections>
        {notifications ? (
          <SavedSwitches
            title="Notifications"
            text="They’re sent to your phone, if you have the app."
            action={settingsPath}
            group="notifications"
            options={notificationOptions(profile.isOrganiser)}
            saved={notifications}
            result={resultOf("notifications")}
          />
        ) : (
          <InlineNote tone="error" title="Couldn’t load your notification settings">
            Try again later.
          </InlineNote>
        )}
        {chapters && (
          <ChapterPicker
            chapters={chapters}
            chosen={profile.homeChapterId}
            result={resultOf("chapter")}
          />
        )}
        {theme}
        <BlockedMembers blocked={blocked} result={resultOf("blocked")} />
        <Section title="Account">
          <p className={page.quiet}>
            You sign in with GitHub, as {profile.githubHandle}. It’s the same account as in the app.
          </p>
          <div className={page.account}>
            {signOut}
            <Link to="/delete-account">Delete your account</Link>
          </div>
        </Section>
      </Sections>
    </TwoColumns>
  );
}

type ChapterPickerProps = {
  chapters: readonly Chapter[];
  chosen: string | null;
  result?: SaveResult;
};

function ChapterPicker({ chapters, chosen, result: loaded }: ChapterPickerProps) {
  const fetcher = useFetcher<SaveResult>();
  const picker = useRef<HTMLDivElement>(null);
  const result = fetcher.data ?? loaded;

  // Goes back to the saved one when a new one couldn't be saved.
  useEffect(() => {
    if (fetcher.data?.problem) picker.current?.closest("form")?.reset();
  }, [fetcher.data]);

  return (
    <AutosaveSection
      title="Chapter"
      text="The city whose meetups you see first."
      action={settingsPath}
      group="chapter"
      fetcher={fetcher}
      saving={fetcher.state !== "idle"}
      result={result}
      onChange={(event) => void fetcher.submit(event.currentTarget)}
    >
      <div ref={picker}>
        <Chips
          label="Your chapter"
          hideLabel
          name="chapterId"
          pickOne
          options={chapters
            .filter(({ kind }) => kind === "CITY")
            .map(({ id, name }) => ({ value: id, label: name }))}
          defaultValues={chosen ? [chosen] : []}
        />
      </div>
    </AutosaveSection>
  );
}
