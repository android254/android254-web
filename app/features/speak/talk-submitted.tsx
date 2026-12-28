import { ButtonLink } from "~/ui/button";
import { IconTile } from "~/ui/icon-tile";
import styles from "./talk-submitted.module.css";
import { talksPath } from "./talk-steps";

export function TalkSubmitted({ firstName }: { firstName: string }) {
  return (
    <section className={styles.submitted}>
      <IconTile icon="checkCircle" size="large" />
      <h1 className={styles.title}>Talk submitted</h1>
      <p className={styles.text}>
        Thanks{firstName && `, ${firstName}`}. Community leads review it next, without seeing your
        name.
      </p>
      <ButtonLink to={talksPath} emphasis="tonal">
        View my talks
      </ButtonLink>
    </section>
  );
}
