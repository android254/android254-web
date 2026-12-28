import { ButtonLink } from "./button";
import styles from "./unavailable.module.css";

export function Unavailable({ title, retry }: { title: string; retry: string }) {
  return (
    <section className={`page ${styles.message}`}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>Check your connection and try again.</p>
      <ButtonLink to={retry}>Try again</ButtonLink>
    </section>
  );
}
