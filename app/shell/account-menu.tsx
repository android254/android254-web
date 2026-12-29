import { useRef } from "react";
import { NavLink } from "react-router";
import { firstNameOf, initialsOf, type Viewer } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import styles from "./account-menu.module.css";
import { memberLinks } from "./navigation";
import { SignOutForm } from "./sign-out-form";

const MENU_ID = "account-menu";

// The browser opens and closes a popover itself, so this works without JavaScript.
export function AccountMenu({ viewer }: { viewer: Viewer }) {
  const menu = useRef<HTMLDivElement>(null);
  const firstName = firstNameOf(viewer.name);
  return (
    <>
      <button type="button" className={styles.trigger} popoverTarget={MENU_ID}>
        <Avatar initials={initialsOf(viewer.name)} photoUrl={viewer.photoUrl} />
        <span className="visually-hidden">{`Signed in as ${firstName}`}</span>
        <span className={styles.name} aria-hidden="true">
          {firstName}
        </span>
      </button>
      <div ref={menu} id={MENU_ID} popover="auto" className={styles.menu}>
        {memberLinks(viewer.isOrganiser).map(({ label, to }) => (
          <NavLink
            key={to}
            className={styles.item}
            to={to}
            end
            onClick={() => menu.current?.hidePopover()}
          >
            {label}
          </NavLink>
        ))}
        <SignOutForm>
          {(sending) => (
            <>
              <button type="submit" className={styles.item} aria-disabled={sending || undefined}>
                {sending ? "Signing out…" : "Sign out"}
              </button>
              <span className="visually-hidden" role="status">
                {sending && "Please wait"}
              </span>
            </>
          )}
        </SignOutForm>
      </div>
    </>
  );
}
