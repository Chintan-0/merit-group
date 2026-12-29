import multer from 'multer';
import path from 'node:path';
import { RequestError } from './http.js';

const extensions = new Set(['.pdf', '.doc', '.docx']);
const mimeTypes = new Set(['application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
// The file name and declared type come from the sender, so check the first bytes too.
const signatures: Record<string, number[]> = {
  '.pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
  '.doc': [0xd0, 0xcf, 0x11, 0xe0],
  '.docx': [0x50, 0x4b, 0x03, 0x04]
};
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 16, fieldSize: 16384 } });

/** Returns the file and its extension, or refuses it. */
export function checkResume(file: Express.Multer.File | undefined, consent: unknown) {
  if (!file) throw new RequestError(400, 'Resume is required');
  const ext = path.extname(file.originalname).toLowerCase();
  if (!extensions.has(ext) || !mimeTypes.has(file.mimetype)) throw new RequestError(400, 'Use a PDF, DOC or DOCX resume');
  if (consent !== 'true') throw new RequestError(400, 'Consent is required');
  if (!signatures[ext].every((byte, i) => file.buffer[i] === byte)) throw new RequestError(400, 'The resume file is not a valid PDF, DOC or DOCX');
  return { file, ext };
}
