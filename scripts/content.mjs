// Loads the browser scripts so Node can use the same content and the same resume model.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../assets/js/${path}.js`, import.meta.url), 'utf8');
const source = ['data', 'resume', 'docx', 'pdf'].map(read).join('\n;\n').replaceAll("'use strict';", '');
const context = {
  TextEncoder,
  Blob,
  Response,
  CompressionStream,
  crypto,
  Uint8Array,
  ArrayBuffer,
  DataView,
  URL,
  atob,
};
export const { ROLES, PHRASES, CREDS, TERMS, SRC, EXAMPLES, LETTERS, Resume, Docx, Pdf } = vm.runInNewContext(
  `${source}\n;({ ROLES, PHRASES, CREDS, TERMS, SRC, EXAMPLES, LETTERS, Resume, Docx, Pdf })`,
  context,
);

export const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
for (const r of ROLES) r.slug = slug(r.name);

const bytes = (file, w) => {
  const b = readFileSync(new URL(`../assets/fonts/${file}-${w}.ttf`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
export const fonts = Object.fromEntries(
  Object.entries(Resume.FONTS).map(([id, { file, serif }]) => [
    id,
    { name: file, serif, regular: bytes(file, 400), bold: bytes(file, 700) },
  ]),
);
// An invented face, drawn for testing.
const face = `data:image/jpeg;base64,${readFileSync(new URL('sample-photo.jpg', import.meta.url)).toString('base64')}`;
export const PHOTO = { src: face, out: face, x: 50, y: 50, zoom: 1 };
