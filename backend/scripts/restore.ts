// Loads a backup's rows into an EMPTY database that already has the migrations applied.
// Run: set RESTORE_DATABASE_URL, then npm run restore -- <backup folder>.
// Resume files are plain copies in the backup's "files" folder; upload them to the bucket separately.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const url = process.env.RESTORE_DATABASE_URL;
if (!url || url === process.env.DATABASE_URL) throw new Error('Set RESTORE_DATABASE_URL to a different, empty database');
if (!process.argv[2]) throw new Error('Give the backup folder');
const data = JSON.parse(await readFile(path.join(process.argv[2], 'data.json'), 'utf8'));

const prisma = new PrismaClient({ datasourceUrl: url });
try {
  await prisma.$transaction(async tx => {
    const rows = await Promise.all([tx.job.count(), tx.candidate.count(), tx.inquiry.count(), tx.staff.count()]);
    if (rows.some(Boolean)) throw new Error('The target database is not empty');
    await tx.job.createMany({ data: data.jobs });
    await tx.candidate.createMany({ data: data.candidates });
    await tx.resume.createMany({ data: data.resumes });
    await tx.application.createMany({ data: data.applications });
    await tx.inquiry.createMany({ data: data.inquiries });
    await tx.staff.createMany({ data: data.staff ?? [] });
    await tx.jobDetails.createMany({ data: data.jobDetails ?? [] });
    await tx.applicationDetails.createMany({ data: data.applicationDetails ?? [] });
    await tx.inquiryDetails.createMany({ data: data.inquiryDetails ?? [] });
    await tx.note.createMany({ data: data.notes ?? [] });
    // empty JSON columns are left out, as Prisma does not accept a plain null for them
    await tx.activity.createMany({ data: (data.activity ?? []).map((row: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null))) });
  });
  console.log('Restored ' + Object.entries(data).map(([name, list]) => name + ' ' + (list as unknown[]).length).join(', '));
} finally { await prisma.$disconnect(); }
