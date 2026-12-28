import { Icon } from "./icon";
import styles from "./select-field.module.css";

type SelectFieldProps = {
  name: string;
  // For screen readers. On screen the first option says it, such as "Any type".
  label: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string;
};

export function SelectField({ name, label, options, defaultValue }: SelectFieldProps) {
  return (
    <span className={styles.field}>
      <select className={styles.select} name={name} aria-label={label} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Icon name="expandMore" />
    </span>
  );
}
