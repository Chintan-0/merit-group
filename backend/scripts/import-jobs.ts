import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';

const file = process.argv[2];
if (!file) throw new Error('Usage: npm run jobs:import -- path/to/jobs.json');
const jobs = JSON.parse(await readFile(file, 'utf8'));
if (!Array.isArray(jobs) || !jobs.length) throw new Error('Expected a non-empty JSON array');
const prisma = new PrismaClient();
try {
  for (const job of jobs) {
    for (const key of ['title', 'industry', 'location', 'employmentType', 'workMode', 'level', 'experience', 'description']) {
      if (typeof job[key] !== 'string' || !job[key].trim()) throw new Error('Missing job field: ' + key);
    }
  }
  await prisma.$transaction(jobs.map(job => prisma.job.create({ data: {
    title: job.title, industry: job.industry, location: job.location, employmentType: job.employmentType,
    workMode: job.workMode, level: job.level, experience: job.experience, description: job.description,
    skills: job.skills || [], openings: job.openings || 1, status: job.status || 'draft'
  } })));
  console.log('Imported ' + jobs.length + ' jobs');
} finally { await prisma.$disconnect(); }
