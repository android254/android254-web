export type Organiser = { name: string; role: string; photoUrl: string | null };
export type Partner = { name: string; logoUrl: string; darkBackground?: boolean };

export const season = 2027;

// Add someone only after they've agreed to the name, role and photo shown. A photo is a GitHub
// avatar address or a file in public/organisers. Without one, their initials show.
export const organisers: Organiser[] = [];

// Add a partner only after they've agreed. Logos go in public/partners.
export const partners: Partner[] = [];
