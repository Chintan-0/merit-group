import { RequestError } from '../../http.js';

export const stages = ['Applied', 'Screening', 'Interview', 'Selected', 'Offer', 'Onboarding', 'Joined'] as const;
export const outcomes = ['active', 'rejected', 'withdrawn'] as const;
type State = { stage: string; outcome: string };

/** The one place that says which moves are allowed. Returns the new state, or refuses with why. */
export function move(from: State, to: { stage?: string; outcome?: string }, reason: string | null): State {
  const need = (why: string) => { if (!reason) throw new RequestError(400, why); };
  const refuse = (why: string) => { throw new RequestError(409, why); };
  if (from.stage === 'Joined') refuse('This person has joined; the record is final');

  if (to.outcome && to.outcome !== from.outcome) {
    if (to.stage && to.stage !== from.stage) refuse('Change the stage or the outcome, not both');
    if (to.outcome === 'rejected') need('Give a reason for the rejection');
    else if (to.outcome === 'active') need('Give a reason for reopening');
    else if (from.outcome !== 'active') refuse('Reopen the application first');
    return { stage: from.stage, outcome: to.outcome };
  }
  if (!to.stage || to.stage === from.stage) refuse('Nothing to change');
  if (from.outcome !== 'active') refuse('Reopen the application first');
  const now = stages.indexOf(from.stage as never), next = stages.indexOf(to.stage as never);
  // offers arrive in a later phase; until then nobody can be shown as having accepted one
  if (next >= stages.indexOf('Onboarding')) refuse('Onboarding and Joined need an accepted offer, which is not built yet');
  if (to.stage === 'Offer' && from.stage !== 'Selected') refuse('An offer needs the candidate to be Selected first');
  if (next !== now + 1) need('Give a reason for skipping or going back');
  return { stage: to.stage!, outcome: 'active' };
}
