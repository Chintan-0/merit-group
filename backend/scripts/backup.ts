// Copies the site's tables and resume files to a folder outside the repository.
// Run: npm run backup -- <folder>. The copy holds personal data: keep it private.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';

const root = path.resolve(import.meta.dirname, '../..');
const target = process.argv[2] && path.resolve(process.argv[2]);
// another drive gives an absolute path, which is outside too
const inside = target ? path.relative(root, target) : '';
if (!target || (!inside.startsWith('..') && !path.isAbsolute(inside))) throw new Error('Give a folder outside the repository');
const out = path.join(target, new Date().toISOString().replace(/[:.]/g, '-'));

const prisma = new PrismaClient();
try {
  const data = {
    jobs: await prisma.job.findMany(), candidates: await prisma.candidate.findMany(),
    resumes: await prisma.resume.findMany(), applications: await prisma.application.findMany(),
    inquiries: await prisma.inquiry.findMany(),
    staff: await prisma.staff.findMany(), activity: await prisma.activity.findMany(),
    jobDetails: await prisma.jobDetails.findMany(), applicationDetails: await prisma.applicationDetails.findMany(),
    inquiryDetails: await prisma.inquiryDetails.findMany(), notes: await prisma.note.findMany()
  };
  await mkdir(path.join(out, 'files'), { recursive: true });
  await writeFile(path.join(out, 'data.json'), JSON.stringify(data, null, 2));
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, SUPABASE_RESUME_BUCKET: bucket } = process.env;
  if (data.resumes.length) {
    if (!url || !key || !bucket) throw new Error('Storage settings are missing, so resume files were not copied');
    const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(bucket);
    for (const resume of data.resumes) {
      const { data: file, error } = await storage.download(resume.objectPath);
      if (error) throw new Error('Could not copy a resume file', { cause: error });
      await writeFile(path.join(out, 'files', path.basename(resume.objectPath)), Buffer.from(await file.arrayBuffer()));
    }
  }
  console.log('Saved to ' + out);
  console.log(Object.entries(data).map(([name, rows]) => name + ' ' + rows.length).join(', '));
} finally { await prisma.$disconnect(); }
