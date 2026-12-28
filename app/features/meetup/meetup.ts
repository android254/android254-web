export type MeetupTalk = { id: string; title: string; time: string; speakers: string[] };

export type Meetup = {
  title: string;
  startsAt: string;
  date: string;
  time: string;
  day: { month: string; date: string; weekday: string };
  // Null when it's online.
  venue: string | null;
  // Null when there's no limit.
  seatsLeft: number | null;
  goingCount: number;
  sessionCount: number;
  talks: MeetupTalk[];
};
