import { ChoiceGroup, type ChoiceGroupProps } from "./choice-group";
import styles from "./switches.module.css";

type SwitchOption = { name: string; title: string; description: string; defaultChecked: boolean };

type SwitchesProps = ChoiceGroupProps & { options: readonly SwitchOption[] };

// Settings that are on or off, saved with the form they're in.
export function Switches({ options, ...group }: SwitchesProps) {
  return (
    <ChoiceGroup {...group}>
      <div className={styles.switches}>
        {options.map(({ title, description, ...input }) => (
          <label key={input.name} className={styles.row}>
            <span>
              <span className={styles.title}>{title}</span>
              <span className={styles.description}>{description}</span>
            </span>
            <input className={styles.switch} type="checkbox" role="switch" {...input} />
          </label>
        ))}
      </div>
    </ChoiceGroup>
  );
}
