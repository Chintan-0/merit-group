import type { Job } from '@prisma/client';

export function jobView(job: Job) {
  return { id: job.id, title: job.title, industry: job.industry, location: job.location,
    exp: job.experience, type: job.employmentType, mode: job.workMode, level: job.level,
    desc: job.description, skills: job.skills, openings: job.openings, status: job.status, open: job.status === 'open',
    days: Math.max(0, Math.floor((Date.now() - job.createdAt.getTime()) / 86400000)) };
}
