import { useState, type ChangeEvent } from "react";
import { ChoiceGroup, type ChoiceGroupProps } from "./choice-group";
import { Icon } from "./icon";
import styles from "./chips.module.css";

export type ChipOption = { value: string; label: string };

type ChipsProps = ChoiceGroupProps & {
  name: string;
  options: readonly ChipOption[];
  // Uses radio buttons, for one choice out of several.
  pickOne?: boolean;
  // Scrolls sideways on small screens, to leave room for what's below.
  oneRow?: boolean;
  defaultValues?: readonly string[];
  // The most that can be picked, and what to say to someone who tries to pick more.
  max?: { count: number; message: string };
};

export function Chips({
  name,
  options,
  pickOne = false,
  oneRow = false,
  defaultValues = [],
  max,
  ...group
}: ChipsProps) {
  const [full, setFull] = useState(false);

  const change = ({ currentTarget: chip }: ChangeEvent<HTMLInputElement>) => {
    if (!max) return;
    const chips = chip.closest("fieldset")?.querySelectorAll("input:checked");
    const overMax = (chips?.length ?? 0) > max.count;
    if (overMax) chip.checked = false;
    setFull(overMax);
  };

  return (
    <ChoiceGroup {...group} pickOne={pickOne}>
      <div className={oneRow ? `${styles.chips} ${styles.oneRow}` : styles.chips}>
        {options.map(({ value, label }) => (
          <label key={value} className={styles.touch}>
            <input
              className={styles.input}
              type={pickOne ? "radio" : "checkbox"}
              name={name}
              value={value}
              required={pickOne && group.required}
              defaultChecked={defaultValues.includes(value)}
              onChange={change}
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
      {max && (
        <p className={styles.full} role="status">
          {full && max.message}
        </p>
      )}
    </ChoiceGroup>
  );
}
