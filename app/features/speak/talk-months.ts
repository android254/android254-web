const names = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isMonth(value: string): boolean {
  return MONTH.test(value);
}

// "2027-03" is March 2027. Written here because browsers can format months differently.
export function monthLabel(month: string, { short = false } = {}): string {
  const [, year, number] = MONTH.exec(month) ?? [];
  const name = names[Number(number) - 1] ?? "";
  return `${short ? name.slice(0, 3) : name} ${year}`;
}
