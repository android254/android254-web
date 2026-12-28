import { ButtonLink } from "~/ui/button";
import styles from "./talk-unavailable.module.css";

export function TalkUnavailable({ title, retry }: { title: string; retry: string }) {
  return (
    <section className={`page ${styles.message}`}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>Check your connection and try again.</p>
      <ButtonLink to={retry}>Try again</ButtonLink>
    </section>
  );
}
