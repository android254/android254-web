import { data } from "react-router";

// Keeps the page open when the connection drops while saving, instead of showing the error page.
// The status stops React Router from loading the page again, which would fail too.
export async function orFailed<Answer, Details extends object = object>(
  answer: Promise<Answer>,
  details?: Details,
) {
  try {
    return await answer;
  } catch (error) {
    if (error instanceof Response) throw error;
    return data({ ...details, problem: "failed" as const }, { status: 503 });
  }
}
