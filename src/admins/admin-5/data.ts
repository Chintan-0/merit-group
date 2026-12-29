// Demonstration data for Merit Flow (Admin 5). Every person and company here is made up.

export const STAGES = ["Applied", "Screening", "Interview", "Selected", "Offer", "Onboarding", "Joined"] as const;
export type Stage = (typeof STAGES)[number];
export type Outcome = "active" | "rejected" | "withdrawn";
export type Role = "Super admin" | "Recruiter" | "Interviewer";

export type Job = { id: string; title: string; industry: string; location: string; type: string; openings: number; status: "draft" | "open" | "paused" | "closed" | "archived"; level?: string; description: string; created: string; department?: string; mode?: string; experience?: string; responsibilities?: string; skills?: string; qualifications?: string };
export type Candidate = { id: string; name: string; email: string; phone: string; location: string; experience: string; skills: string[]; resume: string; resumeId?: string; tags: string[]; notes: { by: string; at: string; text: string }[]; linkedin?: string; erased?: boolean };
export type Application = { id: string; candidateId: string; jobId: string; stage: Stage; outcome: Outcome; applied: string; history: { at: string; text: string }[]; recruiter: string; resumeId?: string };
export type Inquiry = { id: string; company: string; name: string; email: string; service: string; message: string; received: string; handled: boolean; owner: string; status?: InquiryStatus; notes?: string[] };
export type Interview = { id: string; applicationId: string; when: string; round: string; interviewer: string; interviewerId?: string; link: string; status: "scheduled" | "done" | "cancelled"; feedback: string };
export type User = { id: string; name: string; email: string; role: Role; active: boolean };
export type Template = { id: string; name: string; subject: string; body: string };
export type Email = { id: string; to: string; subject: string; at: string };
export type OfferStatus = "draft" | "pending_approval" | "approved" | "sending" | "sent" | "accepted" | "declined" | "withdrawn";
export type Offer = { id: string; applicationId: string; status: OfferStatus; salary: string; joining: string; project: string; documents: Record<string, boolean>; revision?: number; body?: string; letter?: string; approvedBy?: string; sentAt?: string; sentVia?: string; acceptedName?: string; signed?: boolean };

export type Db = {
  jobs: Job[]; candidates: Candidate[]; applications: Application[]; inquiries: Inquiry[];
  interviews: Interview[]; users: User[]; templates: Template[]; outbox: Email[]; offers: Offer[];
  /** true when the server can email offer letters */
  mail?: boolean;
};

export const DOCUMENTS = ["Signed offer letter", "ID proof", "Address proof", "Work authorization", "Bank form"];
export const INDUSTRIES = ["Technology", "Professional services", "Agriculture", "Life sciences"];

const person = (id: string, name: string, location: string, experience: string, skills: string[], tags: string[] = []): Candidate => ({
  id, name, email: name.toLowerCase().replace(" ", ".") + "@example.com", phone: "+1 555 01" + id.slice(1).padStart(2, "0"),
  location, experience, skills, resume: name.replace(" ", "_") + "_resume.pdf", tags, notes: [],
});
const app = (id: string, candidateId: string, jobId: string, stage: Stage, applied: string, outcome: Outcome = "active"): Application => ({
  id, candidateId, jobId, stage, outcome, applied, history: [{ at: applied, text: "Application received" }], recruiter: "",
});

export const SAMPLE: Db = {
  jobs: [
    { id: "j1", title: "Cloud Engineer", industry: "Technology", location: "Austin, TX", type: "Permanent", openings: 2, status: "open", description: "Build and run cloud platforms.", created: "2026-11-16", mode: "Hybrid" },
    { id: "j2", title: "Financial Analyst", industry: "Professional services", location: "Chicago, IL", type: "Contract", openings: 1, status: "open", description: "Forecasting and reporting.", created: "2026-11-16", mode: "Hybrid" },
    { id: "j3", title: "Farm Operations Manager", industry: "Agriculture", location: "Fresno, CA", type: "Permanent", openings: 1, status: "draft", description: "Lead seasonal field teams.", created: "2026-12-20", mode: "Hybrid" },
    { id: "j4", title: "Clinical Data Associate", industry: "Life sciences", location: "Remote", type: "Permanent", openings: 3, status: "closed", description: "Clean and check study data.", created: "2026-10-12", mode: "Remote" },
  ],
  candidates: [
    person("c1", "Priya Shah", "Dallas, TX", "6 years", ["AWS", "Terraform", "Linux"], ["strong"]),
    person("c2", "Marcus Bell", "Austin, TX", "4 years", ["Azure", "Kubernetes"]),
    person("c3", "Elena Ruiz", "Chicago, IL", "3 years", ["Excel", "SQL", "Power BI"]),
    person("c4", "Daniel Kim", "Remote", "8 years", ["GCP", "Python"], ["referral"]),
    person("c5", "Aisha Khan", "Boston, MA", "5 years", ["SAS", "CDISC"]),
    person("c6", "Tom Novak", "Chicago, IL", "7 years", ["Modelling", "Reporting"]),
  ],
  applications: [
    app("a1", "c1", "j1", "Interview", "2026-12-18"),
    app("a2", "c2", "j1", "Applied", "2026-12-26"),
    app("a3", "c3", "j2", "Screening", "2026-12-22"),
    app("a4", "c4", "j1", "Offer", "2026-12-10"),
    app("a5", "c5", "j4", "Onboarding", "2026-11-28"),
    app("a6", "c6", "j2", "Applied", "2026-12-21", "rejected"),
  ],
  inquiries: [
    { id: "q1", company: "Northfield Labs", name: "Grace Liu", email: "grace@example.com", service: "Contract staffing", message: "We need two lab technicians for a six month study starting in February.", received: "2026-12-26", handled: false, owner: "" },
    { id: "q2", company: "Prairie Growers", name: "Sam Ortiz", email: "sam@example.com", service: "Permanent staffing", message: "Looking for an operations manager before the spring season.", received: "2026-12-23", handled: true, owner: "Riya Patel" },
  ],
  interviews: [
    { id: "i1", applicationId: "a1", when: "2026-12-29T11:00", round: "First interview", interviewer: "Sam Lee", link: "https://meet.example.com/abc", status: "scheduled", feedback: "" },
    { id: "i2", applicationId: "a4", when: "2026-12-16T15:00", round: "Final interview", interviewer: "Riya Patel", link: "https://meet.example.com/xyz", status: "done", feedback: "Strong on platform design. Recommend an offer." },
  ],
  users: [
    { id: "u1", name: "Alex Morgan", email: "alex@example.com", role: "Super admin", active: true },
    { id: "u2", name: "Riya Patel", email: "riya@example.com", role: "Recruiter", active: true },
    { id: "u3", name: "Sam Lee", email: "sam.lee@example.com", role: "Interviewer", active: true },
  ],
  templates: [
    { id: "t1", name: "Application received", subject: "We received your application for {role}", body: "Hello {name},\n\nThank you for applying for {role}. Our team will review it and contact you.\n\nMerit Group" },
    { id: "t2", name: "Interview invitation", subject: "Interview for {role}", body: "Hello {name},\n\nWe would like to invite you to an interview for {role}.\n\nMerit Group" },
    { id: "t3", name: "Not selected", subject: "Your application for {role}", body: "Hello {name},\n\nThank you for your time. We will not be moving forward for {role}.\n\nMerit Group" },
    { id: "t4", name: "Offer letter", subject: "Your offer for {role}", body: "Hello {name},\n\nWe are pleased to offer you the role of {role}.\n\nMerit Group" },
  ],
  outbox: [],
  offers: [
    { id: "o1", applicationId: "a4", status: "sent", salary: "$128,000", joining: "2027-02-01", project: "", documents: {} },
    { id: "o2", applicationId: "a5", status: "accepted", salary: "$84,000", joining: "2027-01-11", project: "Study 14", documents: { "Signed offer letter": true, "ID proof": true } },
  ],
};

// More made-up records, so the dashboard has enough to show a shape. Dates end on 28 Dec 2026.
const NAMES = ["Noah Reed", "Mia Chen", "Liam Ortiz", "Ava Brooks", "Ethan Park", "Sofia Marin", "Lucas Grant", "Isla Moore", "Owen Price", "Zara Ali", "Leo Fischer", "Nina Rossi", "Caleb Ward", "Maya Singh", "Jonah Hale", "Ruby Lane", "Felix Braun", "Anika Rao", "Theo Lund", "Clara Voss", "Ravi Menon", "Hana Sato", "Diego Cruz", "Lena Koch", "Arjun Nair", "Emma Stone", "Yusuf Demir", "Grace Kim"];
const PLAN: Stage[] = ["Applied", "Applied", "Applied", "Applied", "Applied", "Screening", "Applied", "Screening", "Applied", "Screening", "Interview", "Applied", "Screening", "Interview", "Screening", "Applied", "Screening", "Interview", "Selected", "Screening", "Interview", "Interview", "Selected", "Selected", "Offer", "Onboarding", "Joined", "Joined"];
const AGO = [0, 1, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 15, 16, 18, 19, 22, 23, 25, 27, 30, 33, 36, 41, 47, 52]; // days before 28 Dec
NAMES.forEach((name, n) => {
  const jobId = ["j1", "j2", "j1", "j4", "j2", "j1", "j2"][n % 7];
  const applied = new Date(Date.UTC(2026, 11, 28 - AGO[n])).toISOString().slice(0, 10);
  SAMPLE.candidates.push(person("c" + (n + 7), name, ["Austin, TX", "Chicago, IL", "Remote", "Boston, MA", "Denver, CO"][n % 5], 2 + (n % 8) + " years", [["AWS", "Linux"], ["Excel", "SQL"], ["Python", "Azure"], ["SAS", "CDISC"]][n % 4]));
  SAMPLE.applications.push(app("a" + (n + 7), "c" + (n + 7), jobId, PLAN[n], applied));
});
SAMPLE.interviews.push(
  { id: "i3", applicationId: "a17", when: "2026-12-29T15:30", round: "First interview", interviewer: "Riya Patel", link: "https://meet.example.com/def", status: "scheduled", feedback: "" },
  { id: "i4", applicationId: "a20", when: "2026-12-30T10:00", round: "Screening call", interviewer: "Sam Lee", link: "https://meet.example.com/ghi", status: "scheduled", feedback: "" },
  { id: "i5", applicationId: "a24", when: "2026-12-31T13:00", round: "Final interview", interviewer: "Alex Morgan", link: "https://meet.example.com/jkl", status: "scheduled", feedback: "" },
);
SAMPLE.inquiries.push(
  { id: "q3", company: "Harbor Analytics", name: "Ivy Tran", email: "ivy@example.com", service: "Contract staffing", message: "We need an analyst for quarter-end reporting.", received: "2026-12-27", handled: false, owner: "" },
  { id: "q4", company: "Summit Clinical", name: "Omar Haddad", email: "omar@example.com", service: "Permanent staffing", message: "Two data associates for a new study.", received: "2026-12-28", handled: false, owner: "" },
);

export const TODAY = "2026-12-28"; // the demo "today"
export const INQUIRY_STATUSES = ["New", "In progress", "Contacted", "Converted", "Closed"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

SAMPLE.applications.forEach((a, n) => {
  a.recruiter = a.stage === "Applied" && n % 3 ? "" : ["Alex Morgan", "Riya Patel"][n % 2];
  if (a.stage !== "Applied") a.history.push({ at: a.applied < "2026-12-24" ? "2026-12-" + (22 + (n % 6)) : TODAY, text: "Moved to " + a.stage });
});
SAMPLE.candidates.forEach((c) => { c.linkedin = "linkedin.com/in/" + c.name.toLowerCase().replace(" ", "-"); });
SAMPLE.inquiries.forEach((q) => { q.status = q.handled ? "Contacted" : "New"; });
SAMPLE.interviews.push(
  { id: "i6", applicationId: "a21", when: "2026-12-23T14:00", round: "First interview", interviewer: "Sam Lee", link: "https://meet.example.com/mno", status: "done", feedback: "" },
);
SAMPLE.offers.push(
  { id: "o3", applicationId: "a31", status: "accepted", salary: "$91,000", joining: "2027-01-18", project: "", documents: { "Signed offer letter": true } },
  { id: "o4", applicationId: "a33", status: "accepted", salary: "$102,000", joining: "2026-12-07", project: "Platform team", documents: Object.fromEntries(DOCUMENTS.map((d) => [d, true])) },
  { id: "o5", applicationId: "a34", status: "accepted", salary: "$78,000", joining: "2026-12-14", project: "Reporting", documents: Object.fromEntries(DOCUMENTS.map((d) => [d, true])) },
);

/** A steady colour number for a person or company, so their avatar looks the same everywhere. */
export const tone = (name: string) => [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 4;
