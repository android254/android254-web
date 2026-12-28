import { developerCount, foundedYear } from "./details";
import styles from "./community-numbers.module.css";

const numbers = [
  { value: developerCount, label: "developers in the community" },
  { value: "60+", label: `meetups since ${foundedYear}` },
  { value: "250+", label: "talks by local speakers" },
  { value: "3 cities", label: "Nairobi · Kampala · Kisumu" },
];

export function CommunityNumbers() {
  return (
    <section className={`page ${styles.section}`} aria-label="Our community in numbers">
      <ul className={styles.numbers}>
        {numbers.map(({ value, label }) => (
          <li key={label}>
            <p className={styles.value}>{value}</p>
            <p className={styles.label}>{label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
