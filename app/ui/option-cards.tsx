import { ChoiceGroup, type ChoiceGroupProps } from "./choice-group";
import { StatusBadge } from "./status-badge";
import styles from "./option-cards.module.css";

export type Option = { value: string; title: string; description?: string; badge?: string };

type OptionCardsProps = ChoiceGroupProps & {
  name: string;
  options: readonly Option[];
  defaultValue?: string;
};

export function OptionCards({ name, options, defaultValue, ...group }: OptionCardsProps) {
  return (
    <ChoiceGroup {...group} pickOne>
      <div className={styles.cards}>
        {options.map((option) => (
          <OptionCard
            key={option.value}
            {...option}
            name={name}
            required={group.required}
            defaultChecked={option.value === defaultValue}
          />
        ))}
      </div>
    </ChoiceGroup>
  );
}

type OptionCardProps = Option & { name: string; required?: boolean; defaultChecked: boolean };

function OptionCard({ title, description, badge, ...input }: OptionCardProps) {
  return (
    <label className={styles.card}>
      <input type="radio" {...input} />
      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      {badge && (
        <span className={styles.badge}>
          <StatusBadge label={badge} />
        </span>
      )}
    </label>
  );
}
