import { useId, useRef, useState, type ChangeEvent } from "react";
import { croppedImage } from "~/core/cropped-image";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import styles from "./poster-field.module.css";

// The size Meetup.com asks for.
const WIDTH = 1200;
const HEIGHT = 675;

type PosterFieldProps = {
  // The address of the saved one.
  saved: string | null;
  error?: string;
  // Setting a file from a script doesn't tell the form about it.
  onChange: () => void;
};

export function PosterField({ saved, error, onChange }: PosterFieldProps) {
  const messageId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  const shown = preview ?? (isRemoved ? null : saved);
  const problem = unreadable ? "Couldn’t open that file. Try a JPG or PNG." : error;

  const choose = async ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
    const file = currentTarget.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }
    const poster = await croppedImage(file, { width: WIDTH, height: HEIGHT, fromTop: 1 / 2 });
    const files = new DataTransfer();
    if (poster) files.items.add(new File([poster.file], "poster.jpg", { type: "image/jpeg" }));
    // The form sends the cropped copy in place of the original.
    currentTarget.files = files.files;
    setUnreadable(!poster);
    setPreview(poster?.preview ?? null);
    onChange();
  };

  const remove = () => {
    if (input.current) input.current.value = "";
    setPreview(null);
    setUnreadable(false);
    setIsRemoved(true);
  };

  return (
    <div className={styles.field}>
      <label className={problem ? `${styles.frame} ${styles.invalid}` : styles.frame}>
        <input
          ref={input}
          className={styles.input}
          type="file"
          name="poster"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Poster"
          aria-invalid={problem ? true : undefined}
          aria-describedby={messageId}
          onChange={(event) => void choose(event)}
        />
        {shown ? (
          <img src={shown} alt="" width={WIDTH} height={HEIGHT} />
        ) : (
          <span className={styles.empty}>
            <Icon name="add" />
            Add a poster
          </span>
        )}
      </label>
      <div className={styles.below}>
        <p id={messageId} className={problem ? styles.problem : undefined}>
          {problem ?? `${WIDTH} × ${HEIGHT} pixels, the same as on Meetup.com. Others are cropped.`}
        </p>
        {shown && (
          <Button emphasis="text" onClick={remove}>
            Remove poster
          </Button>
        )}
      </div>
      {isRemoved && !preview && <input type="hidden" name="removePoster" value="on" />}
    </div>
  );
}
