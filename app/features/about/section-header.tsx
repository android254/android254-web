import styles from "./section-header.module.css";

type SectionHeaderProps = { id: string; overline: string; title: string; text?: string };

export function SectionHeader({ id, overline, title, text }: SectionHeaderProps) {
  return (
    <div className={styles.header}>
      <p className="overline">{overline}</p>
      <h2 className="headline" id={id}>
        {title}
      </h2>
      {text && <p className={styles.text}>{text}</p>}
    </div>
  );
}
