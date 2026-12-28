import styles from "./section-header.module.css";

type SectionHeaderProps = { id: string; overline: string; title: string };

export function SectionHeader({ id, overline, title }: SectionHeaderProps) {
  return (
    <div className={styles.header}>
      <p className="overline">{overline}</p>
      <h2 className="headline" id={id}>
        {title}
      </h2>
    </div>
  );
}
