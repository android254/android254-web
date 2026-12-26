import { legalDetails } from "./details";

export function ContactEmail({ email = legalDetails.contactEmail }: { email?: string | null }) {
  if (email === null) {
    return <>[contact email to confirm]</>;
  }
  return <a href={`mailto:${email}`}>{email}</a>;
}
