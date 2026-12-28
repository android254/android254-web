export type Meetup = {
  title: string;
  startsAt: string;
  date: string;
  time: string;
  // Null when it's online.
  venue: string | null;
  // Null when there's no limit.
  seatsLeft: number | null;
  goingCount: number;
  sessionCount: number;
};
