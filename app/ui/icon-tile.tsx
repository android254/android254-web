import { Icon, type IconName } from "./icon";
import styles from "./icon-tile.module.css";

type IconTileProps = {
  icon: IconName;
  size?: "small" | "medium" | "large";
  tone?: "primary" | "neutral";
};

export function IconTile({ icon, size = "medium", tone = "primary" }: IconTileProps) {
  return (
    <span className={`${styles.tile} ${styles[size]} ${styles[tone]}`}>
      <Icon name={icon} />
    </span>
  );
}
