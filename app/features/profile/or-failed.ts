// Keeps the page open when the connection drops while saving, instead of showing the error page.
export async function orFailed<Answer>(answer: Promise<Answer>) {
  try {
    return await answer;
  } catch (error) {
    if (error instanceof Response) throw error;
    return { problem: "failed" as const };
  }
}
