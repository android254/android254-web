import { Icon } from "~/ui/icon";
import { IconLink } from "~/ui/icon-button";
import styles from "./notification-bell.module.css";

export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  return (
    <IconLink to="/notifications">
      <span className={`${styles.bell} ${unreadCount > 0 ? styles.unread : ""}`}>
        <Icon name="notifications" />
      </span>
      <span className="visually-hidden">
        {unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
      </span>
    </IconLink>
  );
}
