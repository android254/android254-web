import { Icon } from "~/ui/icon";
import styles from "./date-tile.module.css";
import type { MeetupSummary } from "./meetup";

type DateTileProps = {
  meetup: Pick<MeetupSummary, "startsAt" | "day" | "isOver" | "isCancelled"> | null;
  small?: boolean;
};

export function DateTile({ meetup, small = false }: DateTileProps) {
  return (
    <p
      className={`${styles.tile} ${small ? styles.small : ""} ${meetup?.isOver || meetup?.isCancelled ? styles.off : ""}`}
    >
      {meetup ? (
        <time dateTime={meetup.startsAt}>
          <span>{meetup.day.month}</span> <b>{meetup.day.date}</b> <span>{meetup.day.weekday}</span>
        </time>
      ) : (
        <Icon name="event" />
      )}
    </p>
  );
}
