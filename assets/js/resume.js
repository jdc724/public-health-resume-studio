'use strict';
// The resume itself: its shape, the finished document, the checks and the job posting match.
const Resume = (() => {
  const SECTIONS = {
    summary: 'Summary',
    work: 'Experience',
    respond: 'Emergency response',
    projects: 'Practicum and projects',
    edu: 'Education',
    certs: 'Licenses and certifications',
    skills: 'Skills',
    pubs: 'Publications and presentations',
    vol: 'Volunteer and community work',
    langs: 'Languages',
  };
  const ENTRIES = ['work', 'respond', 'projects', 'vol'];
  const ORDER = Object.keys(SECTIONS);
  const NEW_ORDER = [
    'summary',
    'edu',
    'projects',
    'work',
    'respond',
    'certs',
    'skills',
    'vol',
    'pubs',
    'langs',
  ];

  // Designs. Measurements are points on the printed page. Every design keeps the same
  // reading order: name, contact details, main sections, then anything in a side column.
  //   head: plain, band (white text on color), tint (pale band), strip (color along the top edge),
  //         double (lines above and below), rule (heavy line below) or side (bar beside the name)
  //   sec:  plain, under, over, both, thick, short, flank, solid, tint, side or pill
  //   pic:  where a photo goes: right, left, top, edge (fills the end of the header) or side (side column)
  //   col:  side column, left or right, with fill solid or tint. Word files put it after the main sections.
  //   line: jobs along a line with dots.  mono: a badge with initials when there is no photo
  const design = (label, note, font, head, sec, name, h, lead, gap, margin, more = {}) => ({
    label,
    note,
    font,
    head,
    sec,
    name,
    h,
    lead,
    gap,
    margin,
    center: false,
    centerSec: false,
    pic: more.center ? 'top' : 'right',
    ...more,
  });
  const MID = { center: true };
  const ALL_MID = { center: true, centerSec: true };
  const STYLES = {
    classic: design(
      'Classic',
      'Centered name, fine lines',
      'public',
      'plain',
      'under',
      24,
      13,
      1.38,
      11,
      56,
      MID,
    ),
    executive: design(
      'Executive',
      'Serif, framed name',
      'serif',
      'double',
      'under',
      26,
      13.5,
      1.36,
      12,
      60,
      MID,
    ),
    academic: design(
      'Academic',
      'Serif, centered headings',
      'serif',
      'plain',
      'flank',
      23,
      13,
      1.34,
      11,
      62,
      ALL_MID,
    ),
    journal: design('Journal', 'Serif, lines above headings', 'serif', 'plain', 'over', 33, 14, 1.38, 13, 60),
    compact: design('Compact', 'Fits the most on a page', 'public', 'plain', 'under', 20, 12, 1.32, 8, 48),
    ledger: design(
      'Ledger',
      'Tight, headings between lines',
      'public',
      'rule',
      'both',
      21,
      11.5,
      1.32,
      9,
      50,
    ),
    modern: design('Modern', 'Large name, open space', 'public', 'plain', 'plain', 31, 15, 1.45, 14, 58),
    minimal: design('Minimal', 'Quiet, no lines at all', 'clear', 'plain', 'plain', 22, 12.5, 1.42, 13, 64),
    clear: design('Clear', 'Roomy, easiest to read', 'clear', 'rule', 'thick', 28, 15.5, 1.5, 15, 56),
    accent: design('Accent', 'Short bars under headings', 'public', 'strip', 'short', 29, 14, 1.4, 13, 56),
    margin: design('Margin', 'Bars beside name and headings', 'clear', 'side', 'side', 27, 13.5, 1.4, 12, 56),
    shaded: design('Shaded', 'Pale bars behind headings', 'public', 'plain', 'tint', 27, 12.5, 1.38, 12, 54),
    softband: design('Soft band', 'Pale header, short bars', 'clear', 'tint', 'short', 28, 14, 1.4, 13, 56),
    banner: design('Banner', 'Full-color header', 'public', 'band', 'under', 28, 13.5, 1.4, 12, 56),
    statement: design(
      'Statement',
      'Serif, centered color header',
      'serif',
      'band',
      'flank',
      30,
      13.5,
      1.38,
      12,
      60,
      ALL_MID,
    ),
    block: design('Block', 'Solid headings, bold look', 'public', 'rule', 'solid', 28, 12, 1.38, 12, 54),
    portrait: design('Portrait', 'Color header, round photo', 'clear', 'band', 'short', 28, 14, 1.4, 13, 54, {
      pic: 'left',
    }),
    profile: design(
      'Profile',
      'Photo above a centered name',
      'public',
      'tint',
      'flank',
      27,
      13,
      1.4,
      12,
      58,
      ALL_MID,
    ),
    spotlight: design(
      'Spotlight',
      'Large photo at the edge',
      'public',
      'band',
      'thick',
      32,
      14,
      1.4,
      13,
      54,
      {
        pic: 'edge',
      },
    ),
    monogram: design(
      'Monogram',
      'Initials, or your photo',
      'clear',
      'plain',
      'under',
      28,
      13.5,
      1.4,
      12,
      56,
      {
        pic: 'left',
        mono: true,
      },
    ),
    sidebar: design(
      'Sidebar',
      'Color column on the left',
      'public',
      'plain',
      'plain',
      27,
      13.5,
      1.38,
      12,
      42,
      {
        pic: 'side',
        col: 'left',
        fill: 'solid',
      },
    ),
    split: design('Split', 'Pale column with initials', 'clear', 'plain', 'short', 27, 13.5, 1.38, 12, 42, {
      pic: 'side',
      col: 'left',
      fill: 'tint',
      mono: true,
    }),
    column: design(
      'Column',
      'Serif, pale column on the right',
      'serif',
      'plain',
      'under',
      28,
      13.5,
      1.36,
      12,
      42,
      {
        pic: 'side',
        col: 'right',
        fill: 'tint',
      },
    ),
    timeline: design('Timeline', 'Jobs along a line', 'public', 'strip', 'plain', 30, 14.5, 1.4, 13, 56, {
      line: true,
    }),
    pills: design('Pills', 'Rounded color headings', 'clear', 'plain', 'pill', 30, 12, 1.42, 13, 56),
    poster: design('Poster', 'Oversized name', 'public', 'plain', 'over', 46, 14, 1.4, 14, 54),
  };
  const GROUPS = [
    ['With a photo or initials', ['portrait', 'profile', 'spotlight', 'monogram']],
    ['Two columns', ['sidebar', 'split', 'column']],
    ['Modern', ['timeline', 'pills', 'poster', 'modern', 'accent', 'minimal', 'clear']],
    ['Colorful', ['banner', 'softband', 'statement', 'block', 'shaded', 'margin']],
    ['Traditional', ['classic', 'executive', 'academic', 'journal', 'compact', 'ledger']],
  ];
  const ASIDE = ['skills', 'certs', 'langs']; // what a side column holds
  // Every color has at least 7:1 contrast on white, and so does white text on it.
  const COLORS = {
    black: ['Black', '#1c1c1c'],
    slate: ['Slate', '#36424f'],
    navy: ['Navy', '#1f3a70'],
    blue: ['Blue', '#1a4a9c'],
    teal: ['Teal', '#0a4d57'],
    green: ['Green', '#0b4a3e'],
    olive: ['Olive', '#434a12'],
    brown: ['Brown', '#5a3a1c'],
    rust: ['Rust', '#7d2c10'],
    wine: ['Wine', '#6b1639'],
    plum: ['Plum', '#7a1f6b'],
    purple: ['Purple', '#4b2a7b'],
  };
  // word: the closest typeface that comes with Word.
  const FONTS = {
    public: { label: 'Public Sans', file: 'PublicSans', word: 'Calibri' },
    serif: { label: 'Source Serif', file: 'SourceSerif4', word: 'Georgia', serif: true },
    clear: { label: 'Atkinson Hyperlegible', file: 'AtkinsonHyperlegibleNext', word: 'Arial' },
  };
  const PAPERS = { letter: ['Letter (United States)', 612, 792], a4: ['A4', 595.28, 841.89] };
  const SIZES = [10, 11, 12];
  const SETTINGS = {
    local: 'Local, state or Tribal health agency',
    federal: 'Federal agency',
    other: 'Nonprofit, hospital, university or other',
  };

  const FIELDS = {
    basics: ['name', 'creds', 'city', 'phone', 'email', 'link'],
    entry: ['title', 'org', 'place', 'start', 'end', 'hours', 'grade'],
    edu: ['degree', 'school', 'place', 'year', 'note'],
    certs: ['name', 'org', 'date', 'exp'],
    skills: ['k', 'v'],
    letter: ['job', 'org', 'person', 'about', 'address', 'date', 'open', 'proof', 'fit', 'close', 'sign'],
  };
  const SIGN = ['Sincerely', 'Respectfully', 'With appreciation'];

  /* ---------- making and cleaning ---------- */
  const uid = () => Math.random().toString(36).slice(2, 10);
  const newEntry = () => ({
    ...Object.fromEntries(FIELDS.entry.map((k) => [k, ''])),
    now: false,
    bullets: [''],
  });
  const newRow = (kind) => Object.fromEntries(FIELDS[kind].map((k) => [k, '']));
  // A photo keeps its source and crop, so it can be adjusted later. "out" is the square that gets used.
  const isPhoto = (v, max) =>
    typeof v === 'string' && v.length < max && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
  const cleanPhoto = (p) => {
    if (!p || !isPhoto(p.src, 900000) || !isPhoto(p.out, 400000)) return null;
    const num = (v, low, high, other) => Math.min(high, Math.max(low, Number.isFinite(v) ? v : other));
    return {
      src: p.src,
      out: p.out,
      x: num(p.x, 0, 100, 50),
      y: num(p.y, 0, 100, 50),
      zoom: num(p.zoom, 1, 3, 1),
    };
  };
  const str = (v, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const oneOf = (v, list, other) => (list.includes(v) ? v : other);

  // Rebuilds a resume from saved data and keeps only what this version understands,
  // so an old or edited backup can't break the page.
  function clean(raw = {}) {
    const rows = (list, kind) =>
      (Array.isArray(list) ? list : [])
        .filter((x) => x && typeof x === 'object')
        .slice(0, 60)
        .map((x) => Object.fromEntries(FIELDS[kind].map((k) => [k, str(x[k])])));
    const entries = (list) =>
      rows(list, 'entry').map((e, i) => {
        const from = list.filter((x) => x && typeof x === 'object')[i];
        const bullets = (Array.isArray(from.bullets) ? from.bullets : []).slice(0, 40).map((b) => str(b));
        for (const k of ['start', 'end']) if (!/^\d{4}(-\d{2})?$/.test(e[k])) e[k] = '';
        return { ...e, now: from.now === true, bullets: bullets.length ? bullets : [''] };
      });
    const role = ROLES.some((r) => r.id === raw.role) ? raw.role : '';
    const saved = Array.isArray(raw.order) ? raw.order.filter((s) => Object.hasOwn(SECTIONS, s)) : [];
    const base = role === 'new' ? NEW_ORDER : ORDER;
    return {
      id: /^[a-z0-9]{4,20}$/.test(raw.id) ? raw.id : uid(),
      name: str(raw.name, 120) || 'My resume',
      role,
      setting: oneOf(raw.setting, Object.keys(SETTINGS), 'local'),
      style: oneOf(raw.style, Object.keys(STYLES), 'classic'),
      font: oneOf(raw.font, Object.keys(FONTS), ''), // empty: the design's own
      color: oneOf(raw.color, Object.keys(COLORS), 'navy'),
      paper: oneOf(raw.paper, Object.keys(PAPERS), 'letter'),
      size: oneOf(Number(raw.size), SIZES, 11),
      photo: cleanPhoto(raw.photo),
      order: [...new Set([...saved, ...base])],
      basics: Object.fromEntries(FIELDS.basics.map((k) => [k, str(raw.basics?.[k], 300)])),
      summary: str(raw.summary),
      ...Object.fromEntries(ENTRIES.map((k) => [k, entries(raw[k])])),
      edu: rows(raw.edu, 'edu'),
      certs: rows(raw.certs, 'certs'),
      skills: rows(raw.skills, 'skills'),
      pubs: str(raw.pubs, 20000),
      langs: str(raw.langs),
      posting: str(raw.posting, 40000),
      letter: {
        ...Object.fromEntries(FIELDS.letter.map((k) => [k, str(raw.letter?.[k])])),
        sign: oneOf(raw.letter?.sign, SIGN, SIGN[0]),
      },
      t: Number(raw.t) || Date.now(),
    };
  }

  /* ---------- text helpers ---------- */
  const MONTHS =
    'January February March April May June July August September October November December'.split(' ');
  const tidy = (s) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  // Splits text into runs so that [blanks] can be marked everywhere.
  const runs = (s, f) =>
    tidy(s)
      .split(/(\[[^\][]+\])/)
      .filter(Boolean)
      .map((t) => (/^\[.+\]$/.test(t) ? { t, kind: 'blank', f } : { t, f }));
  const plain = (list) => list.map((r) => r.t).join('');
  const month = (d) => {
    const [y, m] = tidy(d).split('-');
    return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : (y ?? '');
  };
  const span = (e) => {
    const end = e.now ? 'present' : month(e.end);
    return [month(e.start), end].filter(Boolean).join(' to ');
  };
  const join = (...parts) => parts.map(tidy).filter(Boolean).join(', ');
  const lines = (s) => s.split('\n').map(tidy).filter(Boolean);
  const webUrl = (s) => {
    const t = tidy(s);
    if (!t) return '';
    try {
      const u = new URL(/^[a-z]+:/i.test(t) ? t : `https://${t}`);
      return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : '';
    } catch {
      return '';
    }
  };
  const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  const entryEmpty = (e) =>
    !['title', 'org', 'place', 'start', 'end', 'hours', 'grade'].some((k) => tidy(e[k])) &&
    !e.bullets.some(tidy);

  // One part color to nine parts white, for pale backgrounds.
  const pale = (hex) =>
    `#${[1, 3, 5]
      .map((i) => Math.round(229.5 + parseInt(hex.slice(i, i + 2), 16) / 10))
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')}`;
  // Class names and style for a web page version of a design.
  const paper = (look) => ({
    cls: [
      `paper t-${look.font} hd-${look.head} sc-${look.sec} pic-${look.pic}`,
      look.center && 'mid',
      look.centerSec && 'mid-sec',
      look.col && `co co-${look.col} fill-${look.fill}`,
      look.line && 'line',
    ]
      .filter(Boolean)
      .join(' '),
    css: `--tint:${look.color};--pale:${look.pale};--name:${look.name / 13};--h:${look.h / 11};--lead:${look.lead + 0.04};--gap:${look.gap / 11}`,
  });

  /* ---------- the finished document, shared by the preview and every download ---------- */
  function build(r) {
    const b = r.basics;
    const contact = [];
    if (tidy(b.city)) contact.push({ t: tidy(b.city), f: 'basics.city' });
    if (tidy(b.phone)) contact.push({ t: tidy(b.phone), f: 'basics.phone' });
    if (tidy(b.email))
      contact.push({
        t: tidy(b.email),
        f: 'basics.email',
        url: isEmail(tidy(b.email)) ? `mailto:${tidy(b.email)}` : '',
        about: `Email ${tidy(b.name) || 'the applicant'}`,
      });
    if (tidy(b.link)) {
      const url = webUrl(b.link);
      contact.push({
        t: tidy(b.link)
          .replace(/^https?:\/\/(www\.)?/i, '')
          .replace(/\/$/, ''),
        f: 'basics.link',
        url,
        about: /linkedin\.com/i.test(url) ? 'LinkedIn profile' : 'Website',
      });
    }

    // One line reads as a paragraph. Several become a list.
    const list = (k) => {
      const items = lines(r[k]).map((l) => runs(l, k));
      return items.length > 1 ? { items } : items.length ? { paras: items } : null;
    };
    const make = {
      summary: () => (tidy(r.summary) ? { paras: [runs(r.summary, 'summary')] } : null),
      edu: () => {
        const entries = r.edu
          .map((e, i) => ({ e, i }))
          .filter(({ e }) => FIELDS.edu.some((k) => tidy(e[k])))
          .map(({ e, i }) => ({
            title: runs(e.degree || '[Degree or program]', `edu.${i}.degree`),
            org: runs(join(e.school, e.place), `edu.${i}.school`),
            dates: tidy(e.year),
            note: runs(e.note, `edu.${i}.note`),
            bullets: [],
          }));
        return entries.length ? { entries } : null;
      },
      certs: () => {
        const items = r.certs
          .map((c, i) => ({ c, i }))
          .filter(({ c }) => tidy(c.name))
          .map(({ c, i }) =>
            runs(join(c.name, c.org, c.date, c.exp && `expires ${month(c.exp)}`), `certs.${i}.name`),
          );
        return items.length ? { items } : null;
      },
      skills: () => {
        const groups = r.skills
          .map((s, i) => ({ k: tidy(s.k), v: runs(s.v, `skills.${i}.v`) }))
          .filter((g) => g.v.length);
        return groups.length ? { groups } : null;
      },
      pubs: () => list('pubs'),
      langs: () => list('langs'),
    };
    for (const kind of ENTRIES)
      make[kind] = () => {
        const entries = r[kind]
          .map((e, i) => ({ e, i }))
          .filter(({ e }) => !entryEmpty(e))
          .map(({ e, i }) => ({
            title: runs(e.title || '[Job title]', `${kind}.${i}.title`),
            org: runs(join(e.org, e.place), `${kind}.${i}.org`),
            dates: span(e),
            note: runs(
              r.setting === 'federal'
                ? join(e.grade, tidy(e.hours) && `${tidy(e.hours)} hours per week`)
                : '',
              `${kind}.${i}.hours`,
            ),
            bullets: e.bullets
              .map((t, j) => runs(t, `${kind}.${i}.bullets.${j}`))
              .filter((list) => list.length),
          }));
        return entries.length ? { entries } : null;
      };

    const name = tidy(b.name);
    return {
      title: name ? `${name}, resume` : 'Resume',
      name: runs(name || '[Your name]', 'basics.name'),
      creds: tidy(b.creds),
      contact,
      sections: r.order.flatMap((id) => {
        const body = make[id]();
        return body ? [{ id, h: SECTIONS[id], ...body }] : [];
      }),
      author: name,
      photo: r.photo ? { data: r.photo.out, alt: `Photo of ${name || 'the applicant'}` } : null,
      initials: STYLES[r.style].mono
        ? name
            .split(' ')
            .filter((w, i, all) => i === 0 || i === all.length - 1)
            .map((w) => [...w][0] ?? '')
            .join('')
            .toUpperCase()
        : '',
      look: {
        ...STYLES[r.style],
        style: r.style,
        font: r.font || STYLES[r.style].font,
        color: COLORS[r.color][1],
        pale: pale(COLORS[r.color][1]),
        size: r.size,
      },
      paper: PAPERS[r.paper].slice(1),
      paperName: r.paper,
      wordFont: FONTS[r.font || STYLES[r.style].font].word,
    };
  }

  /* ---------- the cover letter: the same header and design, with a letter below it ---------- */
  const PARTS = ['open', 'proof', 'fit', 'close'];
  const hasLetter = (r) => [...PARTS, 'job', 'org'].some((k) => tidy(r.letter[k]));
  const today = (d = new Date()) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  function letter(r, now) {
    const l = r.letter;
    const doc = build(r);
    return {
      ...doc,
      title: doc.author ? `${doc.author}, cover letter` : 'Cover letter',
      sections: [],
      letter: {
        date: tidy(l.date) || today(now),
        to: [
          [l.person, 'person'],
          [l.about, 'about'],
          [l.org || '[Organization]', 'org'],
          ...lines(l.address).map((t) => [t, 'address']),
        ]
          .filter(([t]) => tidy(t))
          .map(([t, k]) => runs(t, `letter.${k}`)),
        subject: runs(`Application for ${tidy(l.job) || '[job title]'}`, 'letter.job'),
        // Uses the full name, so nobody's title or gender is guessed.
        greeting: runs(`Dear ${tidy(l.person) || 'hiring team'},`, 'letter.person'),
        paras: PARTS.flatMap((k) => lines(l[k]).map((t) => runs(t, `letter.${k}`))),
        sign: `${l.sign},`,
        name: doc.name,
      },
    };
  }
  // Turns a resume point into a sentence: "Raised coverage" becomes "At the county, I raised coverage."
  function sentence(e, point) {
    const t = tidy(point).replace(/[.;]$/, '');
    const verb = /^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
    const where = tidy(e.org) ? `At ${tidy(e.org)}, I ` : tidy(e.title) ? `As ${tidy(e.title)}, I ` : 'I ';
    return `${where}${verb}.`;
  }
  const fillIn = (t, l) =>
    t.replaceAll('{job}', tidy(l.job) || '[job title]').replaceAll('{org}', tidy(l.org) || '[organization]');

  function toText(doc) {
    if (doc.letter) {
      const l = doc.letter;
      return `${[
        join(plain(doc.name), doc.creds),
        doc.contact.map((c) => c.t).join(' | '),
        '',
        l.date,
        '',
        ...l.to.map(plain),
        '',
        plain(l.subject),
        '',
        ...[l.greeting, ...l.paras].flatMap((p) => [plain(p), '']),
        l.sign,
        plain(l.name),
      ].join('\n')}\n`;
    }
    const out = [join(plain(doc.name), doc.creds), doc.contact.map((c) => c.t).join(' | '), ''];
    for (const s of doc.sections) {
      out.push(s.h.toUpperCase(), '');
      for (const p of s.paras ?? []) out.push(plain(p), '');
      for (const e of s.entries ?? []) {
        out.push(plain(e.title));
        if (e.org.length) out.push(plain(e.org));
        if (e.dates) out.push(e.dates);
        if (e.note.length) out.push(plain(e.note));
        out.push(...e.bullets.map((b) => `- ${plain(b)}`), '');
      }
      for (const g of s.groups ?? []) out.push(`${g.k ? `${g.k}: ` : ''}${plain(g.v)}`);
      for (const i of s.items ?? []) out.push(`- ${plain(i)}`);
      if (s.groups || s.items) out.push('');
    }
    return `${out.join('\n').trim()}\n`;
  }

  // The document as web page markup. "link" turns contact details and blanks into links.
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  function toHtml(doc, { level = 2, blank } = {}) {
    const h = (n) => `h${level + n}`;
    const show = (list) =>
      list
        .map((r) =>
          r.kind !== 'blank'
            ? esc(r.t)
            : blank
              ? `<a class="blank" href="${blank(r.f)}">${esc(r.t)}</a>`
              : `<span class="blank">${esc(r.t)}</span>`,
        )
        .join('');
    const contact = doc.contact.length
      ? `<ul class="r-contact">${doc.contact
          .map((c) => {
            if (!c.url || !blank) return `<li>${esc(c.t)}</li>`;
            const web = /^http/.test(c.url);
            return `<li><a href="${esc(c.url)}"${web ? ' target="_blank" rel="noopener"' : ''}>${esc(c.t)}${web ? '<span class="vh"> (opens in a new tab)</span>' : ''}</a></li>`;
          })
          .join('')}</ul>`
      : '';
    const l = doc.letter;
    const text = (p, cls = '') => `<p${cls && ` class="${cls}"`}>${show(p)}</p>`;
    const body =
      l &&
      `<div class="r-letter"><p>${esc(l.date)}</p><div>${l.to.map((t) => text(t)).join('')}</div><${h(1)} class="r-h"><span>${show(l.subject)}</span></${h(1)}>${[l.greeting, ...l.paras].map((p) => text(p)).join('')}<p>${esc(l.sign)}</p>${text(l.name, 'r-sign')}</div>`;
    const list = (items) => `<ul class="r-list">${items.map((i) => `<li>${show(i)}</li>`).join('')}</ul>`;
    const entry = (e) =>
      `<div class="r-entry"><div class="r-top"><${h(2)}>${show(e.title)}</${h(2)}>${e.org.length ? `<p class="r-org">${show(e.org)}</p>` : ''}${e.dates ? `<p class="r-dates">${esc(e.dates)}</p>` : ''}</div>${e.note.length ? `<p>${show(e.note)}</p>` : ''}${e.bullets.length ? list(e.bullets) : ''}</div>`;
    const section = (s) =>
      `<${h(1)} class="r-h"><span>${esc(s.h)}</span></${h(1)}>${[
        ...(s.paras ?? []).map((p) => `<p>${show(p)}</p>`),
        ...(s.entries ?? []).map(entry),
        ...(s.groups ?? []).map((g) => `<p>${g.k ? `<b>${esc(g.k)}:</b> ` : ''}${show(g.v)}</p>`),
        s.items ? list(s.items) : '',
      ].join('')}`;
    const name = `<${h(0)} class="r-name">${show(doc.name)}${doc.creds ? `<span>, ${esc(doc.creds)}</span>` : ''}</${h(0)}>`;
    const pic = doc.photo
      ? `<img class="r-pic" src="${esc(doc.photo.data)}" alt="${esc(doc.photo.alt)}">`
      : doc.initials
        ? `<span class="r-pic r-mono" aria-hidden="true">${esc(doc.initials)}</span>`
        : '';
    if (!doc.look.col)
      return `<div class="r-head"><div>${name}${contact}</div>${pic}</div>${body ?? doc.sections.map(section).join('\n')}`;
    const part = (aside) =>
      doc.sections
        .filter((s) => ASIDE.includes(s.id) === aside)
        .map(section)
        .join('\n');
    return `<div class="r-cols"><div class="r-head">${name}</div><div class="r-aux">${contact}${pic}</div><div class="r-main">${body ?? part(false)}</div><div class="r-side">${part(true)}</div></div>`;
  }

  /* ---------- checks ---------- */
  const WEAK =
    /^(responsible for|duties include[ds]?|tasked with|worked on|participated in|involved in|in charge of)\b/i;
  const NUMBER =
    /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|dozen|half|hundred|thousand|million)\b/i;
  const quote = (s, n = 48) => `“${s.length > n ? `${s.slice(0, n).trim()}…` : s}”`;

  const ME = /(?<![A-Z][a-z]* )\bI(’m|'m|’ve|'ve)?\s+[a-z]|\bmy\b/;

  // Checks that a resume and a letter share: contact details, letters the typeface lacks, private details.
  function common(r, doc, layout, fix, better) {
    const b = r.basics;
    if (!tidy(b.name)) fix('Add your name.', 'basics.name');
    if (!tidy(b.email) && !tidy(b.phone)) fix('Add an email address or phone number.', 'basics.email');
    else if (tidy(b.email) && !isEmail(tidy(b.email)))
      fix('Your email address looks incomplete.', 'basics.email');
    if (/@example\.(com|org)$/i.test(tidy(b.email)))
      fix(
        'This is still the example’s email address. Replace the example’s details with your own.',
        'basics.email',
      );
    if (tidy(b.link) && !webUrl(b.link)) fix('Your web link isn’t a complete address.', 'basics.link');
    if (layout.missing?.length)
      fix(
        `${FONTS[doc.look.font].label} doesn’t have ${layout.missing.join(' ')}. ${doc.look.font === 'clear' ? 'Choose another typeface, or download the Word file.' : 'Download the Word file instead, or change the spelling.'}`,
        'font',
      );
    if (r.photo && r.setting === 'federal')
      fix('Remove the photo. USAJOBS says to leave photos out.', 'photo');
    const body = toText(doc);
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(body)) fix('Remove what looks like a Social Security number.');
    if (/date of birth|\bborn on\b/i.test(body)) fix('Remove your date of birth.');
    if (/^\d+\s+\S+/.test(tidy(b.city)))
      better('City and state are enough. Leave out your street address.', 'basics.city');
    return body;
  }
  const collector = () => {
    const out = [];
    return {
      out,
      fix: (text, f) => out.push({ level: 'fix', text, f }),
      better: (text, f) => out.push({ level: 'better', text, f }),
    };
  };

  // layout: what the PDF writer measured, { pages, fill, missing }.
  function check(r, layout = {}, today = new Date()) {
    const { out, fix, better } = collector();
    const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const federal = r.setting === 'federal';
    const doc = build(r);
    const body = common(r, doc, layout, fix, better);

    if (!doc.sections.some((s) => s.entries)) fix('Add at least one job, project or degree.', 'work');

    const seen = new Set();
    for (const s of doc.sections) {
      const all = [
        ...(s.paras ?? []),
        ...(s.items ?? []),
        ...(s.groups ?? []).map((g) => g.v),
        ...(s.entries ?? []).flatMap((e) => [e.title, e.org, e.note, ...e.bullets]),
      ].flat();
      for (const run of all) {
        const key = `${run.f}|${run.t}`;
        if (run.kind === 'blank' && !seen.has(key)) {
          seen.add(key);
          fix(`Fill in ${run.t} under ${s.h}.`, run.f);
        }
      }
    }
    if (doc.look.col && federal)
      better('Choose a design with one column. Federal hiring staff recommend it.', 'style');

    const openers = {};
    for (const kind of ENTRIES)
      r[kind].forEach((e, i) => {
        if (entryEmpty(e)) return;
        const at = (k) => `${kind}.${i}.${k}`;
        const what = tidy(e.title) || tidy(e.org) || SECTIONS[kind];
        const bullets = e.bullets.map(tidy);
        const filled = bullets.filter(Boolean);
        if (e.end && e.start && !e.now && e.end.slice(0, e.start.length) < e.start.slice(0, e.end.length))
          fix(`${what}: the end date is before the start date.`, at('end'));
        if (kind === 'work') {
          if (!tidy(e.org)) fix(`${what}: add the employer.`, at('org'));
          if (!e.start || (!e.end && !e.now)) fix(`${what}: add start and end dates.`, at('start'));
          else if (federal && (e.start.length < 7 || (!e.now && e.end.length < 7)))
            fix(`${what}: federal jobs need the month as well as the year.`, at('start'));
          if (federal && !tidy(e.hours)) fix(`${what}: federal jobs need hours per week.`, at('hours'));
          if (!filled.length) better(`${what}: add two or more accomplishments.`, at('bullets.0'));
        }
        if (filled.length > 1 && !filled.some((t) => NUMBER.test(t.replace(/\[[^\]]*\]/g, ''))))
          better(
            `${what}: show scale with a number, such as people served or reports handled.`,
            at('bullets.0'),
          );
        if (filled.length > 7)
          better(
            `${what}: ${filled.length} points is a lot. Keep the strongest five or six.`,
            at('bullets.0'),
          );
        bullets.forEach((t, j) => {
          if (!t) return;
          const f = at(`bullets.${j}`);
          if (WEAK.test(t)) better(`Start with what you did, not ${quote(t.match(WEAK)[0], 30)}.`, f);
          if (t.length > 230) better(`Shorten ${quote(t)}. Aim for two lines.`, f);
          const verb = t.match(/^[A-Za-z]+/)?.[0];
          if (verb) (openers[verb.toLowerCase()] ??= []).push({ verb, f });
        });
      });
    for (const list of Object.values(openers))
      if (list.length > 2)
        better(`${list.length} points start with “${list[0].verb}”. Vary the verbs.`, list[2].f);

    r.certs.forEach((c, i) => {
      if (/^\d{4}-\d{2}$/.test(c.exp) && c.exp < now)
        fix(`${tidy(c.name) || 'A credential'} has expired. Renew it or remove it.`, `certs.${i}.exp`);
    });
    const texts = [
      ['summary', r.summary],
      ...ENTRIES.flatMap((k) =>
        r[k].flatMap((e, i) => e.bullets.map((t, j) => [`${k}.${i}.bullets.${j}`, t])),
      ),
    ];
    const first = texts.find(([, t]) => ME.test(t));
    if (first) better('Leave out “I” and “my”. Resumes drop them.', first[0]);
    if (tidy(r.summary).length > 480) better('Shorten the summary to three or four sentences.', 'summary');
    if (/references (are )?available/i.test(body))
      better('Remove “references available”. Employers will ask when they need them.');
    if (!r.skills.some((s) => tidy(s.v))) better('Add a short skills section.', 'skills');

    if (layout.pages > 2)
      (federal ? fix : better)(
        `The resume is ${layout.pages} pages. ${federal ? 'USAJOBS accepts two at most.' : 'Two is enough for most jobs.'} Cut older or repeated points first.`,
      );
    else if (layout.pages === 2 && layout.fill < 0.18)
      better('Only a few lines reach page 2. Trim a point or two, or choose the compact style.', 'style');
    return out;
  }

  function checkLetter(r, layout = {}, now = new Date()) {
    const { out, fix, better } = collector();
    const l = r.letter;
    const doc = letter(r, now);
    common(r, doc, layout, fix, better);
    if (!tidy(l.job)) fix('Add the job title.', 'letter.job');
    if (!tidy(l.org)) fix('Add the organization.', 'letter.org');
    if (!tidy(l.open)) fix('Write an opening.', 'letter.open');
    if (!tidy(l.proof)) fix('Add evidence that you can do the job.', 'letter.proof');
    if (!tidy(l.fit)) better('Say why you want to work there.', 'letter.fit');
    if (!tidy(l.close)) fix('Write a closing.', 'letter.close');
    const seen = new Set();
    for (const run of doc.letter.paras.flat())
      if (run.kind === 'blank' && !seen.has(run.f + run.t)) {
        seen.add(run.f + run.t);
        fix(`Fill in ${run.t}.`, run.f);
      }

    const text = doc.letter.paras.map(plain).join(' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    // The usual mistake with a reused letter: the last employer's name is still in it.
    if (words && tidy(l.org) && !text.toLowerCase().includes(tidy(l.org).toLowerCase()))
      fix(
        `The letter never mentions ${tidy(l.org)}. Check that no other employer’s name is in it.`,
        'letter.open',
      );
    if (tidy(l.proof) && !NUMBER.test(l.proof.replace(/\[[^\]]*\]/g, '')))
      better('Add a number to your evidence, such as people served or time saved.', 'letter.proof');
    if (words > 420) better(`The letter is ${words} words. Aim for 200 to 400.`, 'letter.proof');
    else if (words && words < 120 && tidy(l.close))
      better(`The letter is only ${words} words. Add an example of your work.`, 'letter.proof');
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const selfish = sentences.filter((t) => /^I\b/.test(t)).length;
    if (sentences.length > 5 && selfish / sentences.length > 0.6)
      better(`${selfish} of ${sentences.length} sentences start with “I”. Vary them.`, 'letter.proof');
    const copied = ENTRIES.flatMap((k) => r[k].flatMap((e) => e.bullets.map(tidy))).filter(
      (t) => t.length > 40 && text.toLowerCase().includes(t.toLowerCase().replace(/[.;]$/, '')),
    );
    if (copied.length)
      better(
        `${quote(copied[0])} is word for word from your resume. Add how you did it or why it matters to them.`,
        'letter.proof',
      );
    if (layout.pages > 1) better('Keep the letter to one page.', 'letter.proof');
    return out;
  }

  /* ---------- job posting match ---------- */
  const cap = /\b[A-Z]{2,}\b|\bR\b/; // abbreviations and the letter R must match exactly
  const finder = (w) =>
    new RegExp(
      `(?<![A-Za-z0-9])${w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/['’]/g, "['’]")}(?![A-Za-z0-9])`,
      cap.test(w) ? '' : 'i',
    );
  let terms;
  function match(r) {
    terms ??= TERMS.map(([label, ...other]) => ({ label, tests: [label, ...other].map(finder) }));
    // Words inside an unfilled [blank] are suggestions, not claims.
    const text = toText(build(r)).replace(/\[[^\][]*\]/g, ' ');
    const wanted = terms.filter((t) => t.tests.some((x) => x.test(r.posting)));
    const has = (t) => t.tests.some((x) => x.test(text));
    return {
      have: wanted.filter(has).map((t) => t.label),
      miss: wanted.filter((t) => !has(t)).map((t) => t.label),
    };
  }

  return {
    SECTIONS,
    ENTRIES,
    STYLES,
    COLORS,
    FONTS,
    GROUPS,
    ASIDE,
    paper,
    PAPERS,
    SIZES,
    SETTINGS,
    MONTHS,
    NEW_ORDER,
    uid,
    clean,
    newEntry,
    newRow,
    entryEmpty,
    span,
    month,
    tidy,
    build,
    toText,
    toHtml,
    check,
    letter,
    checkLetter,
    hasLetter,
    today,
    sentence,
    fillIn,
    SIGN,
    match,
  };
})();
