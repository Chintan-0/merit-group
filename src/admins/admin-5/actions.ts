// What the screens can change. The preview edits its demo data; signed in, each call goes to the API
// and the lists are loaded again, so what is shown is what was saved.
import { preview, TEMPLATE } from "./letter";
import { type Db, type InquiryStatus, type Job, type Outcome, type Stage, TODAY } from "./data";
import { moveTo } from "./ui";

export type CandidateFields = { name: string; email: string; phone: string; location: string; experience: string; skills?: string };
export type Actions = {
  moveStage: (appId: string, stage: Stage, reason?: string) => void;
  setOutcome: (appId: string, outcome: Outcome, reason?: string) => void;
  assign: (appId: string, userId: string) => void;
  addNote: (candidateId: string, text: string) => void;
  editCandidate: (id: string, values: CandidateFields) => Promise<boolean>;
  addCandidate: (values: CandidateFields, jobId: string, resume: File | null) => Promise<boolean>;
  addResume: (candidateId: string, resume: File) => Promise<boolean>;
  apply: (candidateId: string, jobId: string) => void;
  openResume: (resumeId: string) => void;
  saveJob: (id: string, values: Record<string, string>, publish: boolean) => Promise<boolean>;
  jobStatus: (id: string, status: Job["status"]) => void;
  setInquiry: (id: string, change: { status?: InquiryStatus; ownerId?: string }) => void;
  inquiryNote: (id: string, text: string) => void;
  /** Books a call, or moves the one given. Resolves to its id, or nothing if it was not saved. */
  saveInterview: (id: string, values: InterviewFields) => Promise<string | null>;
  cancelInterview: (id: string) => void;
  giveFeedback: (id: string, values: FeedbackFields) => Promise<boolean>;
  saveOffer: (id: string, values: OfferFields) => Promise<string | null>;
  submitOffer: (id: string) => void;
  approveOffer: (id: string, revision: number, mail: boolean) => void;
  sendOffer: (id: string) => void;
  markSent: (id: string) => void;
  answerOffer: (id: string, response: "accepted" | "declined") => void;
  withdrawOffer: (id: string) => void;
  tickDocument: (id: string, item: string, done: boolean) => void;
  downloadOffer: (id: string) => void;
  offerLink: (id: string) => Promise<string | null>;
  openSigned: (id: string) => void;
  eraseCandidate: (id: string) => void;
};
export type OfferFields = { applicationId: string; salary: string; joining: string; project: string; body?: string };
export type InterviewFields = { applicationId: string; round: string; when: string; interviewerId: string; link: string };
export type FeedbackFields = { recommendation: string; technical: string; communication: string; comments: string };

type Change = (fn: (d: Db) => void, message?: string) => void;
const uid = () => Date.now().toString(36);
const list = (text = "") => text.split(",").map((s) => s.trim()).filter(Boolean);
const nameOf = (d: Db, userId: string) => d.users.find((u) => u.id === userId)?.name ?? "";

export function demoActions(change: Change, me: string, toast: (m: string) => void): Actions {
  const application = (d: Db, id: string) => d.applications.find((a) => a.id === id)!;
  const candidate = (d: Db, id: string) => d.candidates.find((c) => c.id === id)!;
  const inquiry = (d: Db, id: string) => d.inquiries.find((q) => q.id === id)!;
  const offer = (d: Db, id: string) => d.offers.find((o) => o.id === id)!;
  return {
    moveStage: (id, stage) => change((d) => moveTo(d, id, stage), "Moved to " + stage),
    setOutcome: (id, outcome) => change((d) => {
      const a = application(d, id);
      a.outcome = outcome;
      a.history.push({ at: TODAY, text: outcome === "active" ? "Reopened" : "Marked " + outcome });
    }, outcome === "active" ? "Reopened" : "Marked " + outcome),
    assign: (id, userId) => change((d) => { application(d, id).recruiter = nameOf(d, userId); }, "Recruiter updated"),
    addNote: (id, text) => change((d) => { candidate(d, id).notes.push({ by: me, at: TODAY, text }); }, "Note added"),
    editCandidate: async (id, values) => { change((d) => { const { skills, ...rest } = values; Object.assign(candidate(d, id), rest, skills === undefined ? {} : { skills: list(skills) }); }, "Saved"); return true; },
    addCandidate: async (values, jobId, resume) => {
      const id = "c" + uid();
      change((d) => {
        d.candidates.unshift({ id, ...values, skills: list(values.skills), resume: resume?.name ?? "No resume yet", tags: [], notes: [] });
        if (jobId) d.applications.unshift({ id: "a" + uid(), candidateId: id, jobId, stage: "Applied", outcome: "active", applied: TODAY, recruiter: me, history: [{ at: TODAY, text: "Added by " + me }] });
      }, "Candidate added");
      return true;
    },
    addResume: async (id, resume) => { change((d) => { candidate(d, id).resume = resume.name; }, "Resume added"); return true; },
    apply: (candidateId, jobId) => change((d) => { d.applications.unshift({ id: "a" + uid(), candidateId, jobId, stage: "Applied", outcome: "active", applied: TODAY, recruiter: me, history: [{ at: TODAY, text: "Added by " + me }] }); }, "Application added"),
    openResume: () => toast("Demo file: there is nothing to download."),
    saveJob: async (id, values, publish) => {
      change((d) => {
        const old = d.jobs.find((j) => j.id === id);
        const next = { ...values, openings: Number(values.openings), status: publish ? "open" as const : old?.status ?? "draft" as const };
        if (old) Object.assign(old, next);
        else d.jobs.unshift({ id: "j" + uid(), created: TODAY, ...next } as unknown as Job);
      }, publish ? "Job published in this demo" : "Saved");
      return true;
    },
    jobStatus: (id, status) => change((d) => { d.jobs.find((j) => j.id === id)!.status = status; }, "Job updated"),
    setInquiry: (id, next) => change((d) => {
      const q = inquiry(d, id);
      if (next.status) q.status = next.status;
      if (next.ownerId !== undefined) q.owner = nameOf(d, next.ownerId);
    }, "Updated"),
    inquiryNote: (id, text) => change((d) => { (inquiry(d, id).notes ??= []).push(text); }, "Note added"),
    saveInterview: async (id, { interviewerId, ...values }) => {
      const next = id || "i" + uid();
      change((d) => {
        const row = { id: next, ...values, interviewer: nameOf(d, interviewerId), interviewerId, status: "scheduled" as const, feedback: "" };
        const old = d.interviews.find((i) => i.id === next);
        if (old) Object.assign(old, row); else d.interviews.push(row);
      }, id ? "Interview rescheduled" : "Interview scheduled (no invite was sent)");
      return next;
    },
    cancelInterview: (id) => change((d) => { d.interviews.find((i) => i.id === id)!.status = "cancelled"; }, "Interview cancelled"),
    saveOffer: async (id, { applicationId, body = TEMPLATE, ...values }) => {
      const next = id || "o" + uid();
      change((d) => {
        const a = application(d, applicationId), job = d.jobs.find((j) => j.id === a.jobId)!;
        const letter = preview(body, { ...values, name: candidate(d, a.candidateId).name, job: job.title, location: job.location, type: job.type, today: TODAY });
        const old = d.offers.find((o) => o.id === next);
        if (old?.status === "accepted") Object.assign(old, { joining: values.joining, project: values.project });
        else if (old) Object.assign(old, values, { body, letter, status: "draft", revision: (old.revision ?? 1) + 1 });
        else d.offers.push({ id: next, applicationId, ...values, body, letter, status: "draft", revision: 1, documents: {} });
        if (old?.status !== "accepted") moveTo(d, applicationId, "Offer");
      }, "Offer saved");
      return next;
    },
    submitOffer: (id) => change((d) => { offer(d, id).status = "pending_approval"; }, "Sent for approval"),
    approveOffer: (id) => change((d) => { Object.assign(offer(d, id), { status: "approved", approvedBy: me }); }, "Approved"),
    sendOffer: (id) => change((d) => { Object.assign(offer(d, id), { status: "sent", sentAt: TODAY, sentVia: "email" }); }, "Marked as sent (nothing was emailed)"),
    markSent: (id) => change((d) => { Object.assign(offer(d, id), { status: "sent", sentAt: TODAY, sentVia: "manual" }); }, "Marked as sent"),
    answerOffer: (id, response) => change((d) => { offer(d, id).status = response; }, "Marked " + response),
    withdrawOffer: (id) => change((d) => { offer(d, id).status = "withdrawn"; }, "Offer withdrawn"),
    tickDocument: (id, item, done) => change((d) => { offer(d, id).documents[item] = done; }, "Checklist updated"),
    downloadOffer: () => toast("Demo offer: there is no file to download."),
    offerLink: async () => window.location.origin + "/offer/#demo-link-does-not-work",
    openSigned: () => toast("Demo offer: there is no signed copy."),
    eraseCandidate: (id) => change((d) => { Object.assign(d.candidates.find((c) => c.id === id)!, { name: "Deleted candidate", email: "", phone: "", location: "", linkedin: "", experience: "", skills: [], notes: [], erased: true }); }, "Personal details deleted"),
    giveFeedback: async (id, v) => {
      change((d) => { const x = d.interviews.find((i) => i.id === id)!; x.status = "done"; x.feedback = `${v.recommendation}\nTechnical ${v.technical}/5 · Communication ${v.communication}/5\n${v.comments}`; }, "Feedback saved");
      return true;
    },
  };
}

type Api = <T>(path: string, method?: string, body?: unknown) => Promise<T>;
export function liveActions(api: Api, reload: () => Promise<void>, toast: (m: string, bad?: boolean) => void, busy: (label: string, on: boolean) => void): Actions {
  // runs a change, shows what happened, and reloads either way
  const run = async (work: () => Promise<unknown>, done: string, label = "Saving…") => {
    busy(label, true);
    try { await work(); toast(done); return true; }
    catch (e) { toast((e as Error).message, true); return false; }
    finally { await reload(); busy(label, false); }
  };
  const form = (file: File) => { const f = new FormData(); f.set("resume", file); f.set("consent", "true"); return f; };
  return {
    moveStage: (id, stage, reason) => { run(() => api(`applications/${id}/stage`, "PATCH", { stage, reason }), "Moved to " + stage); },
    setOutcome: (id, outcome, reason) => { run(() => api(`applications/${id}/stage`, "PATCH", { outcome, reason }), outcome === "active" ? "Reopened" : "Marked " + outcome); },
    assign: (id, recruiterId) => { run(() => api(`applications/${id}/assign`, "PATCH", { recruiterId }), "Recruiter updated"); },
    addNote: (id, text) => { run(() => api(`candidates/${id}/notes`, "POST", { text }), "Note added"); },
    editCandidate: (id, values) => run(() => api(`candidates/${id}`, "PATCH", values), "Saved"),
    addCandidate: (values, jobId, resume) => {
      let created = false;
      return run(async () => {
        const { id } = await api<{ id: string }>("candidates", "POST", values);
        created = true;
        if (resume) await api(`candidates/${id}/resumes`, "POST", form(resume));
        if (jobId) await api(`candidates/${id}/applications`, "POST", { jobId });
      }, "Candidate added", resume ? "Uploading resume…" : "Saving…").then((ok) => ok || created);
    },
    addResume: (id, resume) => run(() => api(`candidates/${id}/resumes`, "POST", form(resume)), "Resume added", "Uploading resume…"),
    apply: (id, jobId) => { run(() => api(`candidates/${id}/applications`, "POST", { jobId }), "Application added"); },
    openResume: async (resumeId) => {
      busy("Preparing download…", true);
      try {
        const { url } = await api<{ url: string }>(`resumes/${resumeId}/link`);
        // the link downloads the file, so the page stays where it is
        window.location.assign(url);
      } catch (e) { toast((e as Error).message, true); }
      busy("Preparing download…", false);
    },
    saveJob: (id, values, publish) => run(async () => {
      if (id === "new") return api("jobs", "POST", { ...values, status: publish ? "open" : "draft" });
      await api("jobs/" + id, "PATCH", values);
      if (publish) await api(`jobs/${id}/status`, "POST", { status: "open" });
    }, publish ? "Job published" : "Saved"),
    jobStatus: (id, status) => { run(() => api(`jobs/${id}/status`, "POST", { status }), "Job updated"); },
    setInquiry: (id, next) => { run(() => api("inquiries/" + id, "PATCH", next), "Updated"); },
    inquiryNote: (id, text) => { run(() => api(`inquiries/${id}/notes`, "POST", { text }), "Note added"); },
    saveInterview: async (id, values) => {
      let saved = id;
      // the field holds this computer's time; the server is told which zone that is
      const body = { ...values, when: new Date(values.when).toISOString() };
      const ok = await run(async () => {
        const row = await api<{ id: string }>(id ? "interviews/" + id : "interviews", id ? "PATCH" : "POST", body);
        saved = row.id;
      }, id ? "Interview rescheduled" : "Interview scheduled. Copy the invite to send it.");
      return ok ? saved : null;
    },
    cancelInterview: (id) => { run(() => api("interviews/" + id, "PATCH", { status: "cancelled" }), "Interview cancelled"); },
    saveOffer: async (id, values) => {
      let saved = id;
      const ok = await run(async () => { saved = (await api<{ id: string }>(id ? "offers/" + id : "offers", id ? "PATCH" : "POST", values)).id; }, "Offer saved");
      return ok ? saved : null;
    },
    submitOffer: (id) => { run(() => api(`offers/${id}/submit`, "POST"), "Sent for approval"); },
    approveOffer: (id, revision, mail) => { run(async () => {
      const result = await api<{ error?: string }>(`offers/${id}/approve`, "POST", { revision });
      if (result.error) throw new Error(result.error);
    }, mail ? "Approved and emailed" : "Approved. Download the letter and send it.", mail ? "Sending…" : "Saving…"); },
    sendOffer: (id) => { run(async () => {
      const result = await api<{ error?: string }>(`offers/${id}/send`, "POST");
      if (result.error) throw new Error(result.error);
    }, "Offer emailed", "Sending…"); },
    markSent: (id) => { run(() => api(`offers/${id}/mark-sent`, "POST"), "Marked as sent"); },
    answerOffer: (id, response) => { run(() => api(`offers/${id}/response`, "POST", { response }), "Marked " + response); },
    withdrawOffer: (id) => { run(() => api(`offers/${id}/withdraw`, "POST"), "Offer withdrawn"); },
    tickDocument: (id, item, done) => { run(() => api(`offers/${id}/checklist`, "PATCH", { item, done }), "Checklist updated"); },
    downloadOffer: async (id) => {
      busy("Preparing letter…", true);
      try {
        const file = await api<{ name: string; pdf: string }>(`offers/${id}/letter`);
        const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(file.pdf), (c) => c.charCodeAt(0))], { type: "application/pdf" }));
        Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) { toast((e as Error).message, true); }
      busy("Preparing letter…", false);
    },
    offerLink: async (id) => {
      let link = "";
      const ok = await run(async () => { link = window.location.origin + "/offer/#" + (await api<{ token: string }>(`offers/${id}/link`, "POST")).token; }, "New link created");
      return ok ? link : null;
    },
    openSigned: async (id) => {
      try { Object.assign(document.createElement("a"), { href: (await api<{ url: string }>(`offers/${id}/signed`)).url }).click(); }
      catch (e) { toast((e as Error).message, true); }
    },
    eraseCandidate: (id) => { run(async () => {
      const result = await api<{ loginLeft: boolean }>(`candidates/${id}/erase`, "POST");
      if (result.loginLeft) toast("Details deleted, but their website sign-in could not be removed. Delete it in Supabase.", true);
    }, "Personal details deleted", "Deleting…"); },
    giveFeedback: (id, values) => run(() => api(`interviews/${id}/feedback`, "POST", values), "Feedback saved"),
  };
}
