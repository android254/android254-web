import { firstNameOf, initialsOf, type Viewer } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import styles from "./account-menu.module.css";
import { SignOutForm } from "./sign-out-form";

const MENU_ID = "account-menu";

// The browser opens and closes a popover itself, so this works without JavaScript.
export function AccountMenu({ viewer }: { viewer: Viewer }) {
  const firstName = firstNameOf(viewer.name);
  return (
    <>
      <button type="button" className={styles.trigger} popoverTarget={MENU_ID}>
        <Avatar initials={initialsOf(viewer.name)} />
        <span className="visually-hidden">{`Signed in as ${firstName}`}</span>
        <span className={styles.name} aria-hidden="true">
          {firstName}
        </span>
      </button>
      <div id={MENU_ID} popover="auto" className={styles.menu}>
        <SignOutForm>
          <button type="submit" className={styles.item}>
            Sign out
          </button>
        </SignOutForm>
      </div>
    </>
  );
}
