// The standard offer wording, and the preview of it. The server fills the real letter the same way.
export const TEMPLATE = `Dear {name},

We are pleased to offer you the position of {job} with Merit Group Inc.

Location: {location}
Employment type: {type}
Salary: {salary}
Start date: {joining}

Please reply to tell us whether you accept this offer. We look forward to having you on the team.

Sincerely,
Merit Group Inc.`;

export const FIELDS = "{name} {job} {location} {type} {salary} {joining} {project} {date}";

const long = (iso: string) => (iso ? new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "");

export function preview(body: string, v: { name: string; job: string; location: string; type: string; salary: string; joining: string; project: string; today: string }) {
  const values: Record<string, string> = { ...v, joining: long(v.joining), date: long(v.today) };
  return body.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
}
