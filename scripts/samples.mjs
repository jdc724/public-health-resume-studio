// Exports resumes and cover letters in every style to samples/ so the files can be checked:
//   npm run samples && scripts/check-pdf.sh
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { Docx, EXAMPLES, PHOTO, Pdf, ROLES, Resume, fonts } from './content.mjs';

const out = new URL('../samples/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const samples = {
  // Long words, accents, many pages, a long name and a link that fills more than one line.
  stress: {
    ...EXAMPLES.nurse,
    setting: 'federal',
    basics: {
      ...EXAMPLES.nurse.basics,
      name: 'Nguyễn Thị Ánh-Søren Wojciechowska de la Peña y Castañeda',
      link: `https://example.com/${'a-very-long-address-'.repeat(8)}`,
    },
    work: Array.from({ length: 9 }, (_, i) => ({
      ...EXAMPLES.nurse.work[i % 2],
      title:
        i % 3
          ? 'Public Health Nurse'
          : 'Senior Coordinator for Immunization, Outbreak Response and School Partnerships across Counties',
      hours: '40',
      grade: 'GS-0610-11',
      bullets: [
        ...EXAMPLES.nurse.work[i % 2].bullets,
        `Unbroken ${'x'.repeat(140)} & <b>tags</b> ≥ 5 “quotes”`,
      ],
    })),
    pubs: 'Peña A, Nguyễn T. An invented article about clinics. Journal of Examples. 2025.\nAn invented talk at a state conference, 2024',
    vol: EXAMPLES.grad.vol,
  },
  empty: {},
  blanks: {
    role: 'epi',
    summary: ROLES[1].summary,
    skills: ROLES[1].skills.map(([k, v]) => ({ k, v })),
    work: [{ title: 'Epidemiologist', bullets: ['Investigated [number] reports of [condition]'] }],
  },
};
for (const [id, ex] of Object.entries(EXAMPLES)) samples[id] = ex;
samples.photo = { ...EXAMPLES.nurse, photo: PHOTO };
samples.letter = { ...EXAMPLES.nurse, photo: PHOTO };
samples['letter-blank'] = {};
samples['letter-long'] = {
  ...samples.stress,
  letter: {
    ...EXAMPLES.nurse.letter,
    job: 'Senior Coordinator for Immunization, Outbreak Response and School Partnerships across Counties',
    proof: Array(9).fill(EXAMPLES.nurse.letter.proof).join('\n'),
  },
};

const styles = Object.keys(Resume.STYLES);
const colors = Object.keys(Resume.COLORS);
let n = 0;
for (const [id, raw] of Object.entries(samples))
  for (const [i, style] of styles.entries()) {
    const resume = Resume.clean({
      ...raw,
      style,
      color: colors[(n + i) % colors.length],
      paper: i % 3 === 2 ? 'a4' : 'letter',
      size: Resume.SIZES[i % 3],
    });
    // Atkinson Hyperlegible has no Vietnamese letters, so the long name uses another typeface.
    if (['stress', 'letter-long'].includes(id) && Resume.STYLES[style].font === 'clear')
      resume.font = 'public';
    const doc = id.startsWith('letter') ? Resume.letter(resume) : Resume.build(resume);
    const { blob, missing, pages } = await Pdf.make(doc, fonts[doc.look.font]);
    if (missing.length) throw new Error(`${id}: the PDF font has no ${missing.join(' ')}`);
    writeFileSync(new URL(`${id}-${style}.pdf`, out), Buffer.from(await blob.arrayBuffer()));
    writeFileSync(new URL(`${id}-${style}.docx`, out), Buffer.from(await Docx.make(doc).arrayBuffer()));
    console.log(`${id}-${style}: ${pages} ${pages === 1 ? 'page' : 'pages'}`);
    n++;
  }
console.log(`Wrote ${n} PDF and ${n} Word files to samples/.`);
