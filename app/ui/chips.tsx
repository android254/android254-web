import { ChoiceGroup, type ChoiceGroupProps } from "./choice-group";
import { Icon } from "./icon";
import styles from "./chips.module.css";

export type ChipOption = { value: string; label: string };

type ChipsProps = ChoiceGroupProps & {
  name: string;
  options: readonly ChipOption[];
  // Uses radio buttons, for one choice out of several.
  pickOne?: boolean;
  defaultValues?: readonly string[];
};

export function Chips({
  name,
  options,
  pickOne = false,
  defaultValues = [],
  ...group
}: ChipsProps) {
  return (
    <ChoiceGroup {...group} pickOne={pickOne}>
      <div className={styles.chips}>
        {options.map(({ value, label }) => (
          <label key={value} className={styles.touch}>
            <input
              className={styles.input}
              type={pickOne ? "radio" : "checkbox"}
              name={name}
              value={value}
              required={pickOne && group.required}
              defaultChecked={defaultValues.includes(value)}
              aria-invalid={(!pickOne && Boolean(group.error)) || undefined}
            />
            <span className={styles.chip}>
              <span className={styles.check}>
                <Icon name="check" />
              </span>
              {label}
            </span>
          </label>
        ))}
      </div>
    </ChoiceGroup>
  );
}
