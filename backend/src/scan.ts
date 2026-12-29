import { RequestError } from './http.js';

export interface Scanner { clean(file: Express.Multer.File): Promise<boolean> }

/** Cloudmersive's virus scan. Off unless CLOUDMERSIVE_API_KEY is set; when on, each uploaded file is sent to them. */
export function createScanner(env = process.env): Scanner | undefined {
  const key = env.CLOUDMERSIVE_API_KEY;
  if (!key) return undefined;
  return {
    async clean(file) {
      const form = new FormData();
      // their service needs no file name, and the candidate's name is often in it
      form.set('inputFile', new Blob([new Uint8Array(file.buffer)]), 'upload');
      const res = await fetch('https://api.cloudmersive.com/virus/scan/file',
        { method: 'POST', headers: { Apikey: key }, body: form, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error('Scan service answered ' + res.status);
      const result = await res.json() as { CleanResult?: unknown };
      if (typeof result.CleanResult !== 'boolean') throw new Error('Unexpected scan answer');
      return result.CleanResult;
    }
  };
}

/** Refuses an infected file. A file that could not be checked is refused too. */
export async function scan(scanner: Scanner | undefined, file: Express.Multer.File): Promise<void> {
  if (!scanner) return;
  let clean: boolean;
  try { clean = await scanner.clean(file); } catch (error) {
    console.error('Virus scan failed:', error instanceof Error ? error.message : error);
    throw new RequestError(503, 'We could not check that file just now. Please try again in a few minutes.');
  }
  if (!clean) throw new RequestError(400, 'That file did not pass the virus check. Please send a different file.');
}
