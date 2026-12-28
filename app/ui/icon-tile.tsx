import { Icon, type IconName } from "./icon";
import styles from "./icon-tile.module.css";

type IconTileProps = { icon: IconName; size?: "small" | "medium" | "large" };

export function IconTile({ icon, size = "medium" }: IconTileProps) {
  return (
    <span className={`${styles.tile} ${styles[size]}`}>
      <Icon name={icon} />
    </span>
  );
}
