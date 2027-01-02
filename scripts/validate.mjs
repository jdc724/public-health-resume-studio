// Checks the content in assets/js/data.js, the resume model and every internal link in the built pages.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CREDS,
  EXAMPLES,
  LETTERS,
  PHOTO,
  PHRASES,
  Pdf,
  ROLES,
  Resume,
  SRC,
  TERMS,
  fonts,
} from './content.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const need = (ok, message) => ok || errors.push(message);
const today = new Date('2026-12-31T12:00:00');

/* ---------- roles, phrases and terms ---------- */
const roleIds = ROLES.map((r) => r.id);
need(new Set(roleIds).size === roleIds.length, 'Role ids must be unique');
for (const r of ROLES) {
  need(r.show.length === 4, `${r.id}: needs four things to show`);
  need(/\[[^\]]+\]/.test(r.summary), `${r.id}: the summary needs blanks to fill`);
  for (const c of r.creds) need(CREDS[c], `${r.id}: unknown credential "${c}"`);
  const n = PHRASES.flatMap((p) => p[1]).filter((p) => p[1].split(' ').includes(r.id)).length;
  need(n >= 8, `${r.id}: has only ${n} phrases`);
}
const phrases = PHRASES.flatMap((p) => p[1]);
need(new Set(phrases.map((p) => p[0])).size === phrases.length, 'Phrases must be unique');
for (const [text, roles] of phrases) {
  for (const id of roles.split(' ')) need(roleIds.includes(id), `Unknown role "${id}" in: ${text}`);
  need(/^[A-Z]/.test(text) && !/[.]$/.test(text), `Start with a capital and leave off the period: ${text}`);
  need((text.match(/\[/g) ?? []).length === (text.match(/\]/g) ?? []).length, `Unclosed bracket: ${text}`);
  // A phrase must not trip the app's own advice once its blanks are filled in.
  const filled = text.replace(/\[[^\]]*\]/g, '12');
  const r = Resume.clean({
    work: [{ title: 'A', org: 'B', start: '2020-01', now: true, bullets: [filled] }],
  });
  const advice = Resume.check(r, {}, today).filter((c) => /bullets/.test(c.f));
  need(!advice.length, `${text}: ${advice[0]?.text}`);
}
need(new Set(TERMS.map((t) => t[0])).size === TERMS.length, 'Terms must be unique');
for (const s of [...Object.values(CREDS), ...Object.values(SRC)])
  need(s.length === 4 && s[3].startsWith('https://'), `${s[0]}: needs four parts and an https link`);

/* ---------- colors: text on white paper needs 7 to 1 ---------- */
const light = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
for (const [name, hex] of Object.values(Resume.COLORS))
  need(1.05 / (light(hex) + 0.05) >= 7, `${name}: contrast is below 7 to 1`);

const pairs = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
for (const color of Object.keys(Resume.COLORS)) {
  const { look } = Resume.build(Resume.clean({ color }));
  for (const text of [look.color, '#0a4f9e', '#1c1c21'])
    need(pairs(text, look.pale) >= 5, `${color}: ${text} on its pale background is below 5 to 1`);
}
need(
  Resume.GROUPS.flatMap((g) => g[1])
    .sort()
    .join() === Object.keys(Resume.STYLES).sort().join(),
  'Every design belongs to one group',
);
need(
  new Set(Object.values(Resume.STYLES).map((s) => s.label)).size === Object.keys(Resume.STYLES).length,
  'Design names must be unique',
);

/* ---------- checks and matching ---------- */
const texts = (raw, layout) => Resume.check(Resume.clean(raw), layout, today).map((c) => c.text);
const says = (raw, pattern, layout) =>
  need(
    texts(raw, layout).some((t) => pattern.test(t)),
    `No check says ${pattern}`,
  );
const quiet = (raw, pattern, layout) =>
  need(!texts(raw, layout).some((t) => pattern.test(t)), `A check wrongly says ${pattern}`);
const job = (x) => ({ work: [{ title: 'Nurse', org: 'County', start: '2020-01', end: '2021-01', ...x }] });
for (const [id, ex] of Object.entries(EXAMPLES)) {
  const r = Resume.clean(ex);
  const doc = Resume.build(r);
  const left = Resume.check(r, Pdf.measure(doc, fonts[doc.look.font]), today).map((c) => c.text);
  need(
    left.length === 1 && /example’s email/.test(left[0]),
    `Example ${id} has open checks: ${left.join(' ')}`,
  );
}
says({}, /Add your name/);
says(job({ end: '2019-12' }), /before the start date/);
quiet(job({ start: '2020', end: '2020-05' }), /before the start date/);
quiet(job({ start: '2020-05', end: '2020' }), /before the start date/);
says({ ...job({ hours: '' }), setting: 'federal' }, /hours per week/);
says({ ...job({ start: '2020' }), setting: 'federal' }, /need the month/);
says(job({ bullets: ['Responsible for clinics'] }), /Start with what you did/);
says(job({ bullets: ['Gave [number] doses'] }), /Fill in \[number\] under Experience/);
says(job({ bullets: ['Ran my clinics for 3 years'] }), /Leave out “I”/);
quiet(job({ bullets: ['Served 4 Title I schools and 2 Level I trauma centers'] }), /Leave out “I”/);
says({ certs: [{ name: 'RN', exp: '2026-11' }] }, /has expired/);
quiet({ certs: [{ name: 'RN', exp: '2026-12' }] }, /has expired/);
says({ setting: 'federal' }, /USAJOBS accepts two/, { pages: 3, fill: 0.5 });
says({ setting: 'federal', photo: PHOTO }, /leave photos out/);
quiet({ photo: PHOTO }, /leave photos out/);
says({ setting: 'federal', style: 'sidebar' }, /one column/);
need(
  Resume.clean({ photo: { ...PHOTO, out: 'data:image/jpeg;base64,x" onerror="' } }).photo === null,
  'Unsafe photo data is refused',
);
says({ summary: 'SSN 123-45-6789' }, /Social Security/);

/* ---------- cover letters ---------- */
need(Object.keys(LETTERS.role).sort().join() === [...roleIds].sort().join(), 'Every job needs a letter line');
for (const part of ['open', 'fit', 'close'])
  for (const [label, text] of LETTERS[part]) {
    need(/\[[^\]]+\]/.test(text), `${label}: a template needs blanks`);
    need(!/[{}]/.test(Resume.fillIn(text, { job: 'A', org: 'B' })), `${label}: unknown {word}`);
  }
for (const [id, ex] of Object.entries(EXAMPLES)) {
  const r = Resume.clean(ex);
  const doc = Resume.letter(r, today);
  const left = Resume.checkLetter(r, Pdf.measure(doc, fonts[doc.look.font]), today).map((c) => c.text);
  need(
    left.length === 1 && /example’s email/.test(left[0]),
    `Example letter ${id} has open checks: ${left.join(' ')}`,
  );
}
const asks = (letter, pattern, raw = {}) =>
  need(
    Resume.checkLetter(Resume.clean({ ...raw, letter }), {}, today).some((c) => pattern.test(c.text)),
    `No letter check says ${pattern}`,
  );
asks({}, /Add the job title/);
asks({ org: 'Oak County', open: 'I would love to join Elm County.' }, /never mentions Oak County/);
asks({ proof: 'I helped many people.' }, /Add a number/);
asks({ open: 'I led [number] clinics.' }, /Fill in \[number\]/);
const point = 'Raised second-dose MMR coverage from 88% to 95%';
need(
  Resume.sentence({ org: 'Oak County' }, point) ===
    'At Oak County, I raised second-dose MMR coverage from 88% to 95%.',
  'A resume point becomes a sentence',
);
asks({ proof: Resume.sentence({ org: 'Oak' }, point) }, /word for word/, {
  work: [{ title: 'Nurse', bullets: [point] }],
});
need(
  /^Dear hiring team,$/m.test(Resume.toText(Resume.letter(Resume.clean({})))),
  'A letter without a name still greets',
);

const match = (posting, raw) => Resume.match(Resume.clean({ posting, ...raw }));
const m = match('Requires RN, GIS and grant writing. Spanish preferred. Able to lift 25 lbs.', {
  summary: 'Registered nurse who uses ArcGIS',
});
need(m.have.join() === 'Geographic information systems (GIS),RN license', `Match found: ${m.have}`);
need(m.miss.join() === 'Grant writing,Spanish', `Match missed: ${m.miss}`);
need(
  !match('You will learn and earn. Our chip shop. Sti', {}).miss.length,
  'Small words are not abbreviations',
);
need(match('Experience with SAS or R', {}).miss.includes('R programming'), 'R is found');
// Every label must find itself, or the match could never be satisfied.
for (const [label] of TERMS)
  need(match(label, { summary: label }).have.includes(label), `Term can’t find itself: ${label}`);

/* ---------- damaged saved data must not break anything ---------- */
for (const raw of [
  undefined,
  { work: [null, 5, { bullets: 'x', start: 'soon' }], order: ['nope', 'edu', 'edu'], size: 'big' },
  { basics: null, skills: {}, edu: 'x', name: 7, style: '__proto__', role: 'constructor' },
]) {
  const r = Resume.clean(raw);
  Resume.toHtml(Resume.build(r));
  Resume.check(r);
  Resume.toHtml(Resume.letter(r));
  Resume.checkLetter(r);
  need(new Set(r.order).size === Object.keys(Resume.SECTIONS).length, 'Section order is repaired');
}

/* ---------- pages ---------- */
const files = [
  'index.html',
  'guide/index.html',
  ...readdirSync(join(ROOT, 'roles')).map((f) => `roles/${f}`),
];
const text = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const titles = new Map();
const views = ['home', 'saved', 'phrases', 'main'];
for (const [file, html] of text) {
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  need(!titles.has(title), `${file}: same title as ${titles.get(title)}`);
  titles.set(title, file);
  const description = html.match(/<meta name="description" content="(.*?)"/)[1];
  need(description.length <= 190, `${file}: description is ${description.length} characters`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
    JSON.parse(json);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [path, hash] = href.split('#');
    let target = path ? normalize(join(dirname(file), path)) : file;
    if (target === '.' || target === './') target = 'index.html';
    if (target.endsWith('/') || ['roles', 'guide'].includes(target)) target = join(target, 'index.html');
    need(existsSync(join(ROOT, target)), `${file}: broken link ${href}`);
    if (hash)
      need(
        target === 'index.html' ? views.includes(hash) : text.get(target)?.includes(`id="${hash}"`),
        `${file}: nothing at ${href}`,
      );
  }
}
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exit(1);
}
console.log(
  `${ROLES.length} roles, ${phrases.length} phrases, ${TERMS.length} posting terms and ${files.length} pages are valid.`,
);
