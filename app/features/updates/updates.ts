import { eventPath } from "~/features/meetup/meetup";
import { managePath } from "~/features/organise/organise";

export const writeUpdatePath = (eventId: string) => `${managePath(eventId)}/updates`;
// Where people read them all.
export const updatesPath = (eventId: string) => `${eventPath(eventId)}#updates`;

export const UPDATE_MAX = 500;

export type Update = {
  id: string;
  text: string;
  // Such as "Today, 9:14 AM".
  sent: string;
};
