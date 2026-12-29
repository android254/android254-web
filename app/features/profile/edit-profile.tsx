import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { TextField } from "~/ui/text-field";
import { editProfilePath, profilePath } from "./profile";
import {
  isChanged,
  LOCATION_MAX,
  NAME_MAX,
  readProfile,
  ROLE_MAX,
  type ProfileAnswers,
  type ProfileErrors,
} from "./profile-answers";

export type EditProfileResult = {
  // What was typed, for a page that loads again without scripts.
  answers?: ProfileAnswers;
  errors?: ProfileErrors;
  problem?: Problem;
};

type EditProfileProps = { answers: ProfileAnswers; result?: EditProfileResult };

export function EditProfile({ answers: saved, result }: EditProfileProps) {
  const answers = result?.answers ?? saved;
  const errors = result?.errors ?? {};
  return (
    <EditForm
      title="Edit profile"
      intro="Members see this in the app too."
      back={{ to: profilePath, label: "Your profile" }}
      action={editProfilePath}
      save="Save changes"
      isChanged={(form) => isChanged(saved, readProfile(form))}
      result={result}
    >
      <section className={styles.group}>
        <h2>About you</h2>
        <TextField
          name="displayName"
          label="Name"
          required
          autoComplete="name"
          defaultValue={answers.displayName}
          maxLength={NAME_MAX}
          error={errors.displayName}
        />
        <TextField
          name="headline"
          label="Role"
          autoComplete="organization-title"
          defaultValue={answers.headline}
          maxLength={ROLE_MAX}
          hint="Shown under your name, e.g. “Android engineer, M-KOPA”"
          error={errors.headline}
        />
        <TextField
          name="location"
          label="Location"
          autoComplete="address-level2"
          defaultValue={answers.location}
          maxLength={LOCATION_MAX}
          error={errors.location}
        />
      </section>
      <section className={styles.group}>
        <h2>Links</h2>
        <TextField
          name="linkedin"
          label="LinkedIn"
          defaultValue={answers.linkedin}
          hint="linkedin.com/in/yourname"
          error={errors.linkedin}
        />
        <TextField name="x" label="X" defaultValue={answers.x} hint="@handle" error={errors.x} />
        <TextField
          name="website"
          label="Website"
          autoComplete="url"
          defaultValue={answers.website}
          hint="Your blog or portfolio"
          error={errors.website}
        />
      </section>
    </EditForm>
  );
}
