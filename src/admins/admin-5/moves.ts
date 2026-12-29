// Asks for a reason where the rules need one. The server applies the same rules and has the last word.
import { type Application, type Outcome, type Stage, STAGES } from "./data";
import { useStore } from "./ui";

export function useMoves() {
  const { db, act, confirm } = useStore();
  const name = (a: Application) => db.candidates.find((c) => c.id === a.candidateId)?.name ?? "this person";
  return {
    stage: (a: Application, stage: Stage) => {
      if (STAGES.indexOf(stage) === STAGES.indexOf(a.stage) + 1) return act.moveStage(a.id, stage);
      confirm(`Move ${name(a)} to ${stage}?`, "Move", (reason) => act.moveStage(a.id, stage, reason), "required");
    },
    outcome: (a: Application, outcome: Outcome) => confirm(
      outcome === "rejected" ? `Reject ${name(a)}?` : outcome === "withdrawn" ? `Mark ${name(a)} as withdrawn?` : `Reopen ${name(a)}'s application?`,
      outcome === "rejected" ? "Reject" : outcome === "withdrawn" ? "Mark withdrawn" : "Reopen",
      (reason) => act.setOutcome(a.id, outcome, reason), outcome === "withdrawn" ? "optional" : "required"),
  };
}
