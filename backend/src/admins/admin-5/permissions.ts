export const roles = ['super_admin', 'recruiter', 'interviewer'] as const;
export type Role = typeof roles[number];

// Who may do what. "assigned" is narrowed to the person's own records where each route is built.
const matrix = {
  'team.manage': ['super_admin'],
  'jobs.manage': ['super_admin', 'recruiter'],
  'candidates.manage': ['super_admin', 'recruiter'],
  'inquiries.manage': ['super_admin', 'recruiter'],
  'offers.manage': ['super_admin', 'recruiter'],
  'offers.approve': ['super_admin'],
  'candidates.anonymise': ['super_admin'],
  'interviews.assigned': ['super_admin', 'recruiter', 'interviewer']
} satisfies Record<string, Role[]>;

export type Capability = keyof typeof matrix;
export const can = (role: string, capability: Capability) => (matrix[capability] as string[]).includes(role);
export const capabilities = (role: string) => (Object.keys(matrix) as Capability[]).filter(c => can(role, c));
