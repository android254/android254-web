import { ChoiceGroup, type ChoiceGroupProps } from "./choice-group";
import styles from "./rating-faces.module.css";

const EYES =
  "M8.6 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5ZM15.4 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z";

// Drawn as in the app: core/ui/src/commonMain/composeResources/drawable/ic_rating_1.xml to 5.
const faces = [
  {
    stars: 1,
    label: "Not for me",
    filled: EYES,
    lines: "M6.8 7.6L9.8 8.6M17.2 7.6L14.2 8.6M8 17.2C10.6667 14.5333 13.3333 14.5333 16 17.2",
  },
  {
    stars: 2,
    label: "Meh",
    filled: EYES,
    lines: "M8.6 16.3C10.8667 15.1667 13.1333 15.1667 15.4 16.3",
  },
  { stars: 3, label: "Okay", filled: EYES, lines: "M8.6 15.6H15.4" },
  { stars: 4, label: "Good", filled: EYES, lines: "M8 14.2C10.6667 16.6 13.3333 16.6 16 14.2" },
  {
    stars: 5,
    label: "Loved it!",
    filled: "M7.4 13.4C10.4667 17.8 13.5333 17.8 16.6 13.4H7.4Z",
    lines:
      "M6.9 10.6C8.03333 9.13333 9.16667 9.13333 10.3 10.6M13.7 10.6C14.8333 9.13333 15.9667 9.13333 17.1 10.6M7.4 13.4C10.4667 17.8 13.5333 17.8 16.6 13.4H7.4Z",
  },
];

type RatingFacesProps = Pick<ChoiceGroupProps, "label" | "overline"> & {
  name: string;
  defaultValue?: number | null;
};

// Five faces, sent as 1 to 5. "No rating" appears once one is picked, and sends an empty value.
export function RatingFaces({ name, defaultValue, ...group }: RatingFacesProps) {
  return (
    <ChoiceGroup {...group} small pickOne>
      <div className={styles.faces}>
        {faces.map(({ stars, label, filled, lines }) => (
          <label key={stars} className={styles.face}>
            <input
              className={styles.input}
              type="radio"
              name={name}
              value={stars}
              defaultChecked={stars === defaultValue}
            />
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="10" />
              <path className={styles.filled} d={filled} />
              <path d={lines} />
            </svg>
            <span>{label}</span>
          </label>
        ))}
      </div>
      <label className={styles.none}>
        <input type="radio" name={name} value="" />
        No rating
      </label>
    </ChoiceGroup>
  );
}
