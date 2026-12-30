import { StatusBadge } from "~/ui/status-badge";
import type { RsvpAnswer } from "./meetup";

export function RsvpStatus({ rsvp }: { rsvp: RsvpAnswer }) {
  switch (rsvp.status) {
    case "going":
      return <StatusBadge tone="success" label="You’re going" />;
    case "waitlisted":
      return <StatusBadge label={`You’re number ${rsvp.position} on the waitlist`} />;
    case "organising":
      return <StatusBadge tone="primary" label="You’re organising" />;
  }
}
