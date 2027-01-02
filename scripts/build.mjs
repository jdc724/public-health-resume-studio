// Writes every generated file from assets/js/data.js and scripts/guide.mjs:
//   roles/*.html, guide/index.html, sitemap.xml, 404.html, and the marked blocks in index.html.
// Run "npm run build" after editing content. "npm run build -- --check" fails if output is out of date.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { CREDS, EXAMPLES, LETTERS, PHRASES, ROLES, Resume, SRC } from './content.mjs';
import { GUIDE } from './guide.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const {
  site: SITE,
  updated: UPDATED,
  googleSiteVerification: GOOGLE,
  connect: CONNECT,
  repository,
} = JSON.parse(readFileSync(join(ROOT, 'site.json'), 'utf8'));
const checking = process.argv.includes('--check');
const NAME = 'Public Health Resume Studio';
const LICENSE = 'https://creativecommons.org/licenses/by/4.0/';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = (items, render) => items.map(render).join('\n');
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`;
const longDate = new Date(`${UPDATED}T12:00:00Z`).toLocaleDateString('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/* ---------- shared pieces ---------- */
const seo = ({ title, description, path, base, data }) => `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#1d2b57">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}assets/img/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A resume beside the words Public Health Resume Studio">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/img/apple-touch-icon.png">
${jsonLd(data)}`;

const browse = (base) => `<nav class="browse" aria-labelledby="browse-h"><h2 id="browse-h">Job guides</h2><ul>
${list(ROLES, (r) => `<li><a href="${base}roles/${r.slug}.html">${esc(r.name)}</a></li>`)}
<li><a href="${base}guide/">Guide to accessible resumes</a></li>
</ul></nav>`;

// Floating invitation. It stays hidden unless connect.js runs, so it can always be closed.
const connect = (base) =>
  CONNECT
    ? `
<aside class="connect" id="connect" aria-label="Connect with ${esc(CONNECT.name)}" hidden>
<img src="${base}${CONNECT.photo}" alt="${esc(CONNECT.name)}" width="72" height="72">
<div><p><strong>${esc(CONNECT.message)}</strong></p>
<p>${esc(CONNECT.invitation)}</p>
<a href="${esc(CONNECT.url)}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg>${esc(CONNECT.button)}<span class="vh"> with ${esc(CONNECT.name)} on LinkedIn (opens in a new tab)</span></a></div>
<button type="button" id="connect-close"><span class="vh">Close this message</span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>
</aside>
<script src="${base}assets/js/connect.js" defer></script>`
    : '';

const footer = (base, app) => `<footer>
${app ? '<p>Your resumes are saved only in this browser. Nothing you type is sent anywhere.</p>\n' : ''}<p>The suggestions are starting points, not promises about what an employer wants. Follow the job posting, and use only what is true for you. The people and organizations in the examples are invented.</p>
<p>Content last reviewed <time datetime="${UPDATED}">${longDate}</time>. Guides and phrases are free to reuse with credit under <a href="${LICENSE}">CC BY 4.0</a>. Resumes you build are yours to use without credit.</p>
<nav aria-label="Footer"><ul><li><a href="${base || './'}">Resume studio</a></li><li><a href="${repository}">Source code on GitHub</a></li><li><a href="${repository}/issues/new/choose">Report a problem</a></li></ul></nav>
</footer>${connect(base)}`;

function page({ title, description, path, heading, lead, cta, main, crumbs, type = 'WebPage', extra = {} }) {
  const base = '../';
  const trail = [['Home', '', base], ...crumbs];
  const data = {
    '@graph': [
      {
        '@type': type,
        name: heading,
        description,
        url: SITE + path,
        inLanguage: 'en',
        dateModified: UPDATED,
        isPartOf: { '@type': 'WebSite', name: NAME, url: SITE },
        license: LICENSE,
        ...extra,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(([name, to], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: SITE + to,
        })),
      },
    ],
  };
  const here = (dir) => (path.startsWith(dir) ? ` aria-current="${path === dir ? 'page' : 'true'}"` : '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${seo({ title, description, path, base, data })}
<link rel="stylesheet" href="${base}assets/css/app.css">
<link rel="stylesheet" href="${base}assets/css/pages.css">
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header>
<a class="brand" href="${base}">Public health resume studio</a>
<nav aria-label="Main"><ul><li><a href="${base}#home">Build</a></li><li><a href="${base}#saved">My resumes</a></li><li><a href="${base}#phrases">Phrase bank</a></li><li><a href="${base}roles/"${here('roles/')}>Job guides</a></li><li><a href="${base}guide/"${here('guide/')}>Accessible resumes</a></li></ul></nav>
</header>
<main id="main" tabindex="-1">
<div class="hero">
<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, , href], i) => (i === trail.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${href}">${esc(name)}</a></li>`)).join('')}</ol></nav>
<h1>${esc(heading)}</h1>
<p>${esc(lead)}</p>
${cta}
</div>
<div class="doc">
${main}
</div>
</main>
${browse(base)}
${footer(base)}
</body>
</html>
`;
}

/* ---------- pages ---------- */
const out = new Map();
const marked = (t) => esc(t).replace(/\[[^\]]+\]/g, '<span class="blank">$&</span>');
const sources = (ids) => `<ul class="res">
${list(ids, (id) => `<li><a href="${esc(SRC[id][3])}">${esc(SRC[id][0])}</a><span>${esc(SRC[id][2])}, ${esc(SRC[id][1])}</span></li>`)}
</ul>`;

for (const r of ROLES) {
  const phrases = PHRASES.map(([topic, all]) => [
    topic,
    all.filter(([, roles]) => roles.split(' ').includes(r.id)),
  ]).filter(([, all]) => all.length);
  const count = phrases.reduce((n, [, all]) => n + all.length, 0);
  const example = Object.values(EXAMPLES).find((e) => e.role === r.id);
  const doc = example && Resume.build(Resume.clean(example));
  out.set(
    `roles/${r.slug}.html`,
    page({
      title: `${r.name} Resume: Examples and Phrases`,
      description: `What to put on a resume for ${r.a}, with a summary, skills, a cover letter line and ${count} phrases you can adapt.`,
      path: `roles/${r.slug}.html`,
      heading: `${r.name} resume guide`,
      lead: r.sum,
      crumbs: [
        ['Job guides', 'roles/', './'],
        [r.name, `roles/${r.slug}.html`],
      ],
      cta: '<a class="cta" href="../">Build this resume</a>',
      main: `<h2>What to show</h2>
<ul class="ticks">
${list(r.show, (s) => `<li>${esc(s)}</li>`)}
</ul>
<h2>A summary to adapt</h2>
<p>Replace the highlighted words with your own facts.</p>
<p class="tip">${marked(r.summary)}</p>
<h2>Accomplishments to adapt</h2>
<p>Use only what is true for you. A few strong points beat a long list.</p>
${list(
  phrases,
  ([topic, all]) => `<h3>${esc(topic)}</h3>
<ul class="ticks">
${list(all, ([t]) => `<li>${marked(t)}</li>`)}
</ul>`,
)}
<h2>Skills</h2>
<ul class="ticks">
${list(r.skills, ([k, v]) => `<li><strong>${esc(k)}:</strong> ${marked(v)}</li>`)}
</ul>
<h2>A cover letter line to adapt</h2>
<p>Say why the work matters to you, in your own words.</p>
<p class="tip">${esc(LETTERS.role[r.id])}</p>
<h2>Credentials to list if you have them</h2>
<ul class="res">
${list(r.creds, (id) => `<li><a href="${esc(CREDS[id][3])}">${esc(CREDS[id][1])}${CREDS[id][1].includes(CREDS[id][0]) ? '' : ` (${esc(CREDS[id][0])})`}</a><span>${esc(CREDS[id][2])}</span></li>`)}
</ul>${
        doc
          ? `
<h2>Example resume</h2>
<p>The person and organizations are invented.</p>
<div class="${Resume.paper(doc.look).cls}" style="${Resume.paper(doc.look).css}">
${Resume.toHtml(doc, { level: 3 })}
</div>
<h2>Example cover letter</h2>
<p>For an invented job, in the same design.</p>
<div class="${Resume.paper(doc.look).cls}" style="${Resume.paper(doc.look).css}">
${Resume.toHtml(Resume.letter(Resume.clean(example), new Date(`${UPDATED}T12:00:00`)), { level: 3 })}
</div>`
          : ''
      }`,
    }),
  );
}
out.set(
  'roles/index.html',
  page({
    title: 'Public Health Resume Guides by Job',
    description: `What to put on your resume for ${ROLES.length} kinds of public health jobs, with phrases, skills and credentials for each.`,
    path: 'roles/',
    heading: 'Resume guides for public health jobs',
    lead: 'What to show, how to say it and which credentials to list.',
    crumbs: [['Job guides', 'roles/']],
    cta: '<a class="cta" href="../">Build a resume</a>',
    type: 'CollectionPage',
    main: `<ul class="rows">
${list(ROLES, (r) => `<li><a href="${r.slug}.html"><b>${esc(r.name)}</b><small>${esc(r.sum)}</small></a></li>`)}
</ul>`,
  }),
);
out.set(
  'guide/index.html',
  page({
    title: 'How to Make an Accessible Resume',
    description:
      'A short guide to resumes that work with screen readers, magnifiers and hiring software, in Word and PDF.',
    path: 'guide/',
    heading: 'How to make an accessible resume',
    lead: 'For any resume, whether or not you build it here.',
    crumbs: [['Accessible resumes', 'guide/']],
    cta: '<a class="cta" href="../">Build a resume</a>',
    main: `${list(GUIDE, ([h, body]) => `<h2>${esc(h)}</h2>\n${body}`)}
<h2>Sources</h2>
${sources(['wcag', 'pac', 'opm', 'applicant', 'usajobs', 'nist'])}`,
  }),
);

/* ---------- home page blocks ---------- */
const HOME = {
  title: 'Public Health Resume Studio: Accessible Resume Builder',
  description: `Build a public health resume and matching cover letter, with phrases for ${ROLES.length} kinds of jobs. Download accessible PDF and Word files. Free and private.`,
};
const fill = (html, name, content) => {
  const mark = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!mark.test(html)) throw new Error(`index.html is missing the ${name} markers`);
  return html.replace(mark, (_, a, b) => `${a}\n${content}\n${b}`);
};
let home = readFileSync(join(ROOT, 'index.html'), 'utf8');
home = fill(
  home,
  'seo',
  seo({
    ...HOME,
    path: '',
    base: '',
    data: {
      '@graph': [
        { '@type': 'WebSite', name: NAME, url: SITE, inLanguage: 'en' },
        {
          '@type': 'WebApplication',
          name: NAME,
          url: SITE,
          description: HOME.description,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          image: `${SITE}assets/img/social-card.png`,
          dateModified: UPDATED,
          audience: { '@type': 'Audience', audienceType: 'Public health job seekers' },
        },
      ],
    },
  }) + (GOOGLE ? `\n<meta name="google-site-verification" content="${esc(GOOGLE)}">` : ''),
);
home = fill(home, 'browse', browse(''));
home = fill(home, 'footer', footer('', true));
out.set('index.html', home);

/* ---------- 404 and sitemap ---------- */
out.set(
  '404.html',
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found | ${NAME}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="${SITE}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${SITE}assets/css/app.css">
<link rel="stylesheet" href="${SITE}assets/css/pages.css">
</head>
<body>
<main>
<div class="hero"><h1>Page not found</h1><p>The page may have moved. The resume studio links to everything.</p><a class="cta" href="${SITE}">Open the resume studio</a></div>
</main>
</body>
</html>
`,
);
const paths = [...out.keys()]
  .filter((p) => p !== '404.html')
  .map((p) => p.replace(/index\.html$/, ''))
  .sort();
out.set(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list(paths, (p) => `<url><loc>${SITE}${p}</loc><lastmod>${UPDATED}</lastmod></url>`)}
</urlset>
`,
);

/* ---------- write or compare ---------- */
const stale = [];
for (const [path, raw] of out) {
  const text = raw.replace(/\n{2,}/g, '\n');
  const file = join(ROOT, path);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
  stale.push(path);
  if (!checking) {
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}
for (const f of existsSync(join(ROOT, 'roles')) ? readdirSync(join(ROOT, 'roles')) : [])
  if (!out.has(`roles/${f}`)) stale.push(`roles/${f} (no longer generated: delete it)`);
if (checking && stale.length) {
  console.error(`Out of date. Run "npm run build" and commit:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
console.log(
  checking ? `${out.size} generated files are up to date.` : `Wrote ${stale.length} of ${out.size} files.`,
);
