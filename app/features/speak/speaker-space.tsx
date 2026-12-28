import type { ReactNode } from "react";
import { initialsOf, photoUrlOf, type Viewer } from "~/core/viewer";
import { BackLink } from "~/ui/back-link";
import { MeetupBadge } from "~/ui/meetup-badge";
import styles from "./speaker-space.module.css";

type SpeakerSpaceProps = {
  viewer: Viewer | null;
  back: { to: string; label: string };
  children: ReactNode;
};

const PHOTO_PIXELS = 256;

// A member's own pages, with their speaker badge beside the content on wide screens.
export function SpeakerSpace({ viewer, back, children }: SpeakerSpaceProps) {
  const holder = viewer && {
    name: viewer.name,
    initials: initialsOf(viewer.name),
    photoUrl: photoUrlOf(viewer.photoUrl, PHOTO_PIXELS),
  };
  return (
    <div className={styles.page}>
      <div className={styles.back}>
        <BackLink to={back.to}>{back.label}</BackLink>
      </div>
      <div className={styles.badge}>
        <MeetupBadge roles={["Speaker"]} holder={holder} />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
