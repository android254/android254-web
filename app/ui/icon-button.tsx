import type { ComponentProps, ReactNode } from "react";
import { NavLink } from "react-router";
import styles from "./icon-button.module.css";

type IconButtonProps = Omit<ComponentProps<"button">, "type" | "className">;

export function IconButton(props: IconButtonProps) {
  return <button type="button" className={styles.button} {...props} />;
}

export function IconLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink className={styles.button} to={to} end>
      {children}
    </NavLink>
  );
}
