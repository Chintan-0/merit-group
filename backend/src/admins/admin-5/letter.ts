import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { RequestError } from '../../http.js';

export const fields = ['name', 'job', 'location', 'type', 'salary', 'joining', 'project', 'date'] as const;
type Values = Record<typeof fields[number], string>;

/** Puts the details into the wording. A misspelt {field} is refused rather than sent as typed. */
export function fill(body: string, values: Values): string {
  return body.replace(/\{(\w+)\}/g, (all, key: string) => {
    if (!(fields as readonly string[]).includes(key)) throw new RequestError(400, `Unknown field ${all} in the letter`);
    return values[key as keyof Values];
  });
}

// the built-in PDF fonts cover Western European text only
const printable = (text: string) => text.replace(/\r/g, '').replace(/\t/g, '  ').replace(/₹/g, 'INR ')
  .normalize('NFC').replace(/[^\n\x20-\x7e\xa0-\xff‘’“”–—•€…]/g, '?');

export async function pdf(letter: string, date: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const width = 595, height = 842, margin = 64, size = 11, leading = 16;
  const navy = rgb(0.08, 0.14, 0.24), grey = rgb(0.47, 0.51, 0.59);
  let page = doc.addPage([width, height]);
  page.drawText('Merit Group Inc.', { x: margin, y: height - margin, size: 18, font: bold, color: navy });
  page.drawText(date, { x: margin, y: height - margin - 20, size, font, color: grey });
  let y = height - margin - 56;
  const line = (text: string) => {
    if (y < margin) { page = doc.addPage([width, height]); y = height - margin; }
    page.drawText(text, { x: margin, y, size, font, color: navy });
    y -= leading;
  };
  const fits = (text: string) => font.widthOfTextAtSize(text, size) <= width - margin * 2;
  for (const paragraph of printable(letter).split('\n')) {
    let current = '';
    for (let word of paragraph.split(' ')) {
      const next = current ? current + ' ' + word : word;
      if (fits(next)) { current = next; continue; }
      if (current) line(current);
      // a single word wider than the page is cut where it has to be
      while (!fits(word)) {
        let n = word.length - 1;
        while (n > 1 && !fits(word.slice(0, n))) n--;
        line(word.slice(0, n));
        word = word.slice(n);
      }
      current = word;
    }
    line(current);
  }
  return Buffer.from(await doc.save());
}
