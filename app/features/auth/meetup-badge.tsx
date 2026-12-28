import { useEffect, useState } from "react";
import { AppLogo } from "~/ui/brand";
import styles from "./meetup-badge.module.css";

const ROLES = ["Member", "Speaker", "Sponsor", "Supporter"] as const;
export type BadgeRole = (typeof ROLES)[number];

const INVITES: Record<BadgeRole, string> = {
  Member: "Meet · Learn · Connect",
  Speaker: "Share the stage",
  Sponsor: "Back a meetup",
  Supporter: "Keep it going",
};

// By then the title beside it has typed its second name and is resting.
const FIRST_TURN_MILLIS = 8_000;
const NEXT_TURN_MILLIS = 3_000;

type FaceProps = { role: BadgeRole; back?: boolean };

function Face({ role, back = false }: FaceProps) {
  return (
    <div className={back ? `${styles.face} ${styles.back}` : styles.face} data-role={role}>
      <p className={styles.band}>Android254</p>
      <AppLogo size={84} />
      <p className={styles.role}>{role}</p>
      <p className={styles.invite}>{INVITES[role]}</p>
      <span className={styles.code} />
    </div>
  );
}

// Decoration only, so it's hidden from screen readers and keyboards. It turns through every role
// once, back to the first, and then only when clicked, so it never keeps moving beside the button.
export function MeetupBadge({ firstRole }: { firstRole: BadgeRole }) {
  const [turns, setTurns] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || turns >= ROLES.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = turns === 0 ? FIRST_TURN_MILLIS : NEXT_TURN_MILLIS;
    const timer = setTimeout(() => setTurns(turns + 1), wait);
    return () => clearTimeout(timer);
  }, [held, turns]);

  // The side facing away gets its next role just before it turns into view.
  const roleAt = (turn: number) =>
    ROLES[(ROLES.indexOf(firstRole) + turn) % ROLES.length] ?? firstRole;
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
          <Face role={roleAt(front)} />
          <Face role={roleAt(back)} back />
        </div>
      </div>
    </div>
  );
}
