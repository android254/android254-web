import type { ComponentProps } from "react";
import styles from "./icon-button.module.css";

type IconButtonProps = Omit<ComponentProps<"button">, "type" | "className">;

export function IconButton(props: IconButtonProps) {
  return <button type="button" className={styles.button} {...props} />;
}
