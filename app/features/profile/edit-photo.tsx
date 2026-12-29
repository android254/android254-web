import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useFetcher } from "react-router";
import type { CroppedImage } from "~/core/cropped-image";
import { initialsOf, isOwnPhoto, photoUrlOf } from "~/core/viewer";
import form from "~/features/editing/edit-form.module.css";
import { problems, type Problem } from "~/features/editing/problems";
import { Avatar } from "~/ui/avatar";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./edit-photo.module.css";
import { squarePhoto } from "./photo-file";
import { photoPath, type Profile } from "./profile";

const PHOTO_PIXELS = 192;

export type PhotoResult = { saved?: true; problem?: Problem };

// The member's photo, with a button that opens a dialog to change it.
export function EditPhoto({ profile }: { profile: Profile }) {
  const fetcher = useFetcher<PhotoResult>();
  const dialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<CroppedImage | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const saving = fetcher.state !== "idle";
  const restoring = saving && fetcher.formData?.get("intent") === "github";
  const photo = {
    initials: initialsOf(profile.displayName),
    photoUrl: photoUrlOf(profile.avatarUrl, PHOTO_PIXELS),
    size: "extraLarge",
  } as const;

  useEffect(() => {
    if (fetcher.data?.saved) dialog.current?.close();
  }, [fetcher.data]);

  const choose = async ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
    const file = currentTarget.files?.[0];
    // Lets the same file be picked again.
    currentTarget.value = "";
    if (!file) return;
    const square = await squarePhoto(file);
    setUnreadable(!square);
    if (square) setChosen(square);
  };

  const send = (name: string, value: string | Blob) => {
    const answers = new FormData();
    answers.set(name, value);
    void fetcher.submit(answers, {
      method: "post",
      action: photoPath,
      encType: "multipart/form-data",
    });
  };

  return (
    <div className={styles.photo}>
      <Avatar {...photo} />
      <button type="button" className={styles.edit} onClick={() => dialog.current?.showModal()}>
        <Icon name="edit" />
        <span className="visually-hidden">Change photo</span>
      </button>
      <dialog
        ref={dialog}
        className={form.dialog}
        aria-labelledby="photo-title"
        onClose={() => {
          setChosen(null);
          setUnreadable(false);
        }}
      >
        <h2 id="photo-title">Profile photo</h2>
        <p>Members see it beside your name, in the app too.</p>
        <span className={styles.preview}>
          <Avatar {...photo} photoUrl={chosen?.preview ?? photo.photoUrl} />
          {!chosen && isOwnPhoto(profile.avatarUrl) && (
            <Button
              emphasis="text"
              busy={restoring}
              onClick={() => !saving && send("intent", "github")}
            >
              Use my GitHub photo
            </Button>
          )}
          {chosen && !saving && (
            <Button emphasis="text" onClick={() => picker.current?.click()}>
              Choose another
            </Button>
          )}
        </span>
        <span role="alert">
          {unreadable && (
            <span className={styles.error}>Couldn’t open that file. Try a JPG or PNG.</span>
          )}
          {!saving && fetcher.data?.problem && problems[fetcher.data.problem]}
        </span>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          aria-label="Photo"
          hidden
          onChange={(event) => void choose(event)}
        />
        <div>
          <Button emphasis="text" onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
          {chosen ? (
            <Button busy={saving} onClick={() => send("photo", chosen.file)}>
              Save photo
            </Button>
          ) : (
            <Button disabled={saving} onClick={() => picker.current?.click()}>
              Choose a photo
            </Button>
          )}
        </div>
      </dialog>
    </div>
  );
}
