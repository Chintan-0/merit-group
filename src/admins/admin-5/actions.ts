// What the screens can change. The preview edits its demo data; signed in, each call goes to the API
// and the lists are loaded again, so what is shown is what was saved.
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
};

type Change = (fn: (d: Db) => void, message?: string) => void;
const uid = () => Date.now().toString(36);
const list = (text = "") => text.split(",").map((s) => s.trim()).filter(Boolean);
const nameOf = (d: Db, userId: string) => d.users.find((u) => u.id === userId)?.name ?? "";

export function demoActions(change: Change, me: string, toast: (m: string) => void): Actions {
  const application = (d: Db, id: string) => d.applications.find((a) => a.id === id)!;
  const candidate = (d: Db, id: string) => d.candidates.find((c) => c.id === id)!;
  const inquiry = (d: Db, id: string) => d.inquiries.find((q) => q.id === id)!;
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
  };
}
