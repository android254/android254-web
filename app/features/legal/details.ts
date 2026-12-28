export type LegalDetails = {
  effectiveDate: string | null;
  contactEmail: string | null;
  usageDataRetention: string | null;
};

// A null detail shows in brackets on the page and keeps the legal pages out of search engines.
export const legalDetails: LegalDetails = {
  effectiveDate: "1 January 2027",
  contactEmail: "droiddevelopers254@gmail.com",
  usageDataRetention: "1 year",
};

export function isDraft(details: LegalDetails): boolean {
  return Object.values(details).some((detail) => detail === null);
}

export function effectiveNote(details: LegalDetails): string {
  return `Effective ${details.effectiveDate ?? "[date to confirm]"}`;
}
