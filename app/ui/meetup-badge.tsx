import { useEffect, useState } from "react";
import { Avatar } from "./avatar";
import { AppLogo } from "./brand";
import styles from "./meetup-badge.module.css";

export type BadgeRole = "Member" | "Speaker" | "Sponsor" | "Supporter";

const INVITES: Record<BadgeRole, string> = {
  Member: "Meet · Learn · Connect",
  Speaker: "Share the stage",
  Sponsor: "Back a meetup",
  Supporter: "Keep it going",
};

// By then the title beside it has typed its second name and is resting.
const FIRST_TURN_MILLIS = 8_000;
const NEXT_TURN_MILLIS = 3_000;

export type BadgeHolder = { name: string; initials: string; photoUrl: string | null };

type FaceProps = { role: BadgeRole; holder?: BadgeHolder | null; back?: boolean };

function Face({ role, holder, back = false }: FaceProps) {
  return (
    <div className={back ? `${styles.face} ${styles.back}` : styles.face} data-role={role}>
      <p className={styles.band}>Android254</p>
      {holder ? (
        <>
          <div className={styles.photo}>
            <Avatar initials={holder.initials} photoUrl={holder.photoUrl} />
          </div>
          <p className={styles.holder}>{holder.name}</p>
          <p className={styles.title}>{role}</p>
        </>
      ) : (
        <>
          <AppLogo size={84} />
          <p className={styles.role}>{role}</p>
          <p className={styles.invite}>{INVITES[role]}</p>
        </>
      )}
      <span className={styles.code} />
    </div>
  );
}

type MeetupBadgeProps = {
  roles: readonly [BadgeRole, ...BadgeRole[]];
  holder?: BadgeHolder | null;
};

// Decoration only, so it's hidden from screen readers and keyboards. It turns through its roles
// once, back to the first, and then only when clicked, so it never keeps moving beside the button.
// With one role it only turns when clicked. A holder's name and photo are on the front.
export function MeetupBadge({ roles, holder }: MeetupBadgeProps) {
  const [turns, setTurns] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || roles.length === 1 || turns >= roles.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = turns === 0 ? FIRST_TURN_MILLIS : NEXT_TURN_MILLIS;
    const timer = setTimeout(() => setTurns(turns + 1), wait);
    return () => clearTimeout(timer);
  }, [held, roles, turns]);

  // The side facing away gets its next role just before it turns into view.
  const roleAt = (turn: number) => roles[turn % roles.length] ?? roles[0];
  const isBackShowing = turns % 2 === 1;
  const front = isBackShowing ? turns - 1 : turns;
  const back = isBackShowing ? turns : Math.max(turns - 1, 1);

  return (
    <div
      className={styles.lanyard}
      aria-hidden="true"
      onClick={() => setTurns(turns + 1)}
      onPointerEnter={(event) => setHeld(event.pointerType === "mouse")}
      onPointerLeave={() => setHeld(false)}
    >
      <span className={styles.strap} />
      <span className={styles.clip} />
      <div className={styles.badge}>
        {/* No style before the first turn: the security policy blocks inline styles in the HTML. */}
        <div
          className={styles.card}
          style={turns ? { transform: `rotateY(${turns * 180}deg)` } : undefined}
        >
          <Face role={roleAt(front)} holder={holder} />
          <Face role={roleAt(back)} back />
        </div>
      </div>
    </div>
  );
}
