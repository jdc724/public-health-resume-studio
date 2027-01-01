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

  // Measurements are points on the printed page. Every color has at least 7:1 contrast on white.
  const STYLES = {
    classic: { label: 'Classic', center: true, rule: true, name: 24, h: 13, lead: 1.38, gap: 11, margin: 56 },
    modern: { label: 'Modern', center: false, rule: false, name: 31, h: 15, lead: 1.45, gap: 14, margin: 58 },
    compact: { label: 'Compact', center: false, rule: true, name: 20, h: 12, lead: 1.32, gap: 8, margin: 48 },
  };
  const COLORS = {
    black: ['Black', '#1c1c1c'],
    navy: ['Navy', '#1f3a70'],
    green: ['Green', '#0b4a3e'],
    wine: ['Wine', '#6b1639'],
    purple: ['Purple', '#4b2a7b'],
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
  };

  /* ---------- making and cleaning ---------- */
  const uid = () => Math.random().toString(36).slice(2, 10);
  const newEntry = () => ({
    ...Object.fromEntries(FIELDS.entry.map((k) => [k, ''])),
    now: false,
    bullets: [''],
  });
  const newRow = (kind) => Object.fromEntries(FIELDS[kind].map((k) => [k, '']));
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
      color: oneOf(raw.color, Object.keys(COLORS), 'navy'),
      paper: oneOf(raw.paper, Object.keys(PAPERS), 'letter'),
      size: oneOf(Number(raw.size), SIZES, 11),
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
      look: { ...STYLES[r.style], style: r.style, color: COLORS[r.color][1], size: r.size },
      paper: PAPERS[r.paper].slice(1),
      paperName: r.paper,
    };
  }

  function toText(doc) {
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
    return `<${h(0)} class="r-name">${show(doc.name)}${doc.creds ? `<span>, ${esc(doc.creds)}</span>` : ''}</${h(0)}>
${doc.contact.length ? `<ul class="r-contact">${doc.contact.map((c) => `<li>${c.url && blank ? `<a href="${esc(c.url)}"${/^http/.test(c.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(c.t)}${/^http/.test(c.url) ? '<span class="vh"> (opens in a new tab)</span>' : ''}</a>` : esc(c.t)}</li>`).join('')}</ul>` : ''}
${doc.sections
  .map(
    (s) =>
      `<${h(1)} class="r-h">${esc(s.h)}</${h(1)}>${(s.paras ?? []).map((p) => `<p>${show(p)}</p>`).join('')}${(
        s.entries ?? []
      )
        .map(
          (e) =>
            `<div class="r-entry"><div class="r-top"><${h(2)}>${show(e.title)}</${h(2)}>${e.org.length ? `<p class="r-org">${show(e.org)}</p>` : ''}${e.dates ? `<p class="r-dates">${esc(e.dates)}</p>` : ''}</div>${e.note.length ? `<p>${show(e.note)}</p>` : ''}${e.bullets.length ? `<ul class="r-list">${e.bullets.map((b) => `<li>${show(b)}</li>`).join('')}</ul>` : ''}</div>`,
        )
        .join(
          '',
        )}${(s.groups ?? []).map((g) => `<p>${g.k ? `<b>${esc(g.k)}:</b> ` : ''}${show(g.v)}</p>`).join('')}${
        s.items ? `<ul class="r-list">${s.items.map((i) => `<li>${show(i)}</li>`).join('')}</ul>` : ''
      }`,
  )
  .join('\n')}`;
  }

  /* ---------- checks ---------- */
  const WEAK =
    /^(responsible for|duties include[ds]?|tasked with|worked on|participated in|involved in|in charge of)\b/i;
  const NUMBER =
    /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|dozen|half|hundred|thousand|million)\b/i;
  const quote = (s, n = 48) => `“${s.length > n ? `${s.slice(0, n).trim()}…` : s}”`;

  // layout: what the PDF writer measured, { pages, fill, missing }.
  function check(r, layout = {}, today = new Date()) {
    const out = [];
    const fix = (text, f) => out.push({ level: 'fix', text, f });
    const better = (text, f) => out.push({ level: 'better', text, f });
    const b = r.basics;
    const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const federal = r.setting === 'federal';
    const doc = build(r);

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
    if (layout.missing?.length)
      fix(
        `The PDF font doesn’t have ${layout.missing.join(' ')}. Download the Word file instead, or change the spelling.`,
      );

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
    const first = texts.find(([, t]) => /(?<![A-Z][a-z]* )\bI(’m|'m|’ve|'ve)?\s+[a-z]|\bmy\b/.test(t));
    if (first) better('Leave out “I” and “my”. Resumes drop them.', first[0]);
    if (tidy(r.summary).length > 480) better('Shorten the summary to three or four sentences.', 'summary');
    const body = toText(doc);
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(body)) fix('Remove what looks like a Social Security number.');
    if (/date of birth|\bborn on\b/i.test(body)) fix('Remove your date of birth.');
    if (/^\d+\s+\S+/.test(tidy(b.city)))
      better('City and state are enough. Leave out your street address.', 'basics.city');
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
    match,
  };
})();
