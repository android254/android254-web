import styles from "./switches.module.css";

type SwitchOption<Name> = { name: Name; title: string; description: string; checked: boolean };

type SwitchesProps<Name> = {
  // Names the group for screen readers. The heading on screen is up to the page.
  label: string;
  options: readonly SwitchOption<Name>[];
  onChange: (name: Name, checked: boolean) => void;
};

// Settings that are on or off.
export function Switches<Name extends string>({ label, options, onChange }: SwitchesProps<Name>) {
  return (
    <div className={styles.switches} role="group" aria-label={label}>
      {options.map(({ name, title, description, checked }) => (
        <label key={name} className={styles.row}>
          <span className={styles.title}>
            {title}
            <span className={styles.description}>{description}</span>
          </span>
          <input
            className={styles.switch}
            type="checkbox"
            role="switch"
            name={name}
            checked={checked}
            onChange={(event) => onChange(name, event.currentTarget.checked)}
          />
        </label>
      ))}
    </div>
  );
}
