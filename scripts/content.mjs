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
};
export const { ROLES, PHRASES, CREDS, TERMS, SRC, EXAMPLES, Resume, Docx, Pdf } = vm.runInNewContext(
  `${source}\n;({ ROLES, PHRASES, CREDS, TERMS, SRC, EXAMPLES, Resume, Docx, Pdf })`,
  context,
);

export const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
for (const r of ROLES) r.slug = slug(r.name);

const font = (w) => {
  const b = readFileSync(new URL(`../assets/fonts/PublicSans-${w}.ttf`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
export const fonts = { regular: font(400), bold: font(700) };
