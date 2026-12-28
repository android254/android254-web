import { Switches } from "~/ui/switches";
import { TextField } from "~/ui/text-field";
import { editProfilePath, visibilities, VISIBILITY_ID } from "./profile";
import {
  LOCATION_MAX,
  NAME_MAX,
  ROLE_MAX,
  type ProfileAnswers,
  type ProfileErrors,
} from "./profile-answers";
import { ProfileForm, type Problem } from "./profile-form";
import styles from "./profile-form.module.css";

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
    <ProfileForm
      title="Edit profile"
      intro="Your photo comes from GitHub, so change it there."
      action={editProfilePath}
      save="Save changes"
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
      <div className={styles.group} id={VISIBILITY_ID}>
        <Switches
          label="How others see you"
          options={visibilities.map((option) => ({
            ...option,
            defaultChecked: answers[option.name],
          }))}
        />
      </div>
    </ProfileForm>
  );
}
