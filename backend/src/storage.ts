import { createClient } from '@supabase/supabase-js';

export interface ResumeStorage {
  upload(file: Express.Multer.File, objectPath: string): Promise<void>;
  remove(objectPath: string): Promise<void>;
  /** A link that stops working after a minute. */
  link?(objectPath: string, fileName: string): Promise<string>;
}

export function createResumeStorage(): ResumeStorage {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, SUPABASE_RESUME_BUCKET: bucket } = process.env;
  const client = url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  }) : null;
  return {
    async upload(file, objectPath) {
      if (!client || !bucket) throw new Error('Resume storage is not configured');
      const { error } = await client.storage.from(bucket).upload(objectPath, file.buffer, {
        contentType: file.mimetype, upsert: false
      });
      if (error) throw new Error('Resume upload failed', { cause: error });
    },
    async link(objectPath, fileName) {
      if (!client || !bucket) throw new Error('Resume storage is not configured');
      const { data, error } = await client.storage.from(bucket).createSignedUrl(objectPath, 60, { download: fileName });
      if (error) throw new Error('Could not open the resume', { cause: error });
      return data.signedUrl;
    },
    async remove(objectPath) {
      if (!client || !bucket) return;
      const { error } = await client.storage.from(bucket).remove([objectPath]);
      if (error) throw new Error('Resume cleanup failed', { cause: error });
    }
  };
}
