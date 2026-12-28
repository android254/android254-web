import type { ReactNode } from "react";
import type { Talk } from "./talk";

export type Stage = {
  name: string;
  text: string;
  // Without it, every stage before the current one is done.
  done?: boolean;
  // Shown in place of the name.
  control?: ReactNode;
};
// `current` is the index of the stage the talk is in. A draft and a declined talk have no stages.
export type Progress = { state: string; note?: string; stages: Stage[]; current: number };

const review = {
  name: "Blind review",
  text: "Community leads review it without seeing your name.",
};
const decision = { name: "Decision", text: "We email you and notify you in the app." };
const onStage = {
  name: "On stage",
  text: "Accepted speakers get a rehearsal slot and a mentor.",
};

export function progressOf({ status, panelists }: Talk): Progress {
  switch (status.type) {
    case "DRAFT":
      return {
        state: "Draft",
        note: "Not sent yet. Finish it whenever you like.",
        stages: [],
        current: 0,
      };
    case "SUBMITTED": {
      const { at, editedAt } = status;
      const edited = editedAt ? `, edited ${formatDate(editedAt)}` : "";
      const sent = { name: "Sent", text: formatDate(at) + edited };
      const waiting = panelists.filter((invite) => invite.status === "PENDING").length;
      if (waiting === 0) {
        return { state: "In review", stages: [sent, review, decision, onStage], current: 1 };
      }
      const accept = {
        name: "Speakers accept",
        text: `It goes to review once ${waiting === 1 ? "1 invited speaker has" : `${waiting} invited speakers have`} accepted.`,
      };
      return {
        state: "Waiting for speakers",
        stages: [sent, accept, review, decision],
        current: 1,
      };
    }
    case "ACCEPTED": {
      const sent = { name: "Sent", text: formatDate(status.submittedAt) };
      const accepted = { name: "Accepted", text: "You’re in." };
      return { state: "Accepted", stages: [sent, review, accepted, onStage], current: 3 };
    }
    case "DECLINED":
      return {
        state: "Not selected",
        note: "Not this time. The call for speakers is open all year, so you can pitch another.",
        stages: [],
        current: 0,
      };
  }
}

// Named, so the server and the browser write the same date.
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});

function formatDate(time: string): string {
  return date.format(new Date(time));
}
