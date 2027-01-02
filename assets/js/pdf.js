'use strict';
// Writes a tagged PDF/UA-1 file: structure tree, reading order, embedded fonts, link descriptions,
// bookmarks, language and title. Page decoration is marked as an artifact.
const Pdf = (() => {
  const INK = '0.11 0.11 0.13 rg';
  const BLUE = '0.04 0.31 0.62';
  const rgb = (h) => [1, 3, 5].map((i) => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
  const f = (n) => String(Math.round(n * 100) / 100);

  /* ---------- fonts ---------- */
  function readFont(buffer, name) {
    const v = new DataView(buffer);
    const tables = {};
    for (let i = 0; i < v.getUint16(4); i++) {
      const o = 12 + i * 16;
      tables[String.fromCharCode(...new Uint8Array(buffer, o, 4))] = v.getUint32(o + 8);
    }
    const em = v.getUint16(tables.head + 18);
    const count = v.getUint16(tables.hhea + 34);
    const advance = (g) => (v.getUint16(tables.hmtx + 4 * Math.min(g, count - 1)) * 1000) / em;
    const cmap = new Map();
    let sub = 0;
    for (let i = 0; i < v.getUint16(tables.cmap + 2); i++) {
      const at = tables.cmap + v.getUint32(tables.cmap + 8 + i * 8);
      if (v.getUint16(at) === 4) sub = at;
    }
    const segs = v.getUint16(sub + 6) / 2;
    for (let i = 0; i < segs; i++) {
      const end = v.getUint16(sub + 14 + i * 2);
      const start = v.getUint16(sub + 16 + segs * 2 + i * 2);
      const delta = v.getUint16(sub + 16 + segs * 4 + i * 2);
      const at = sub + 16 + segs * 6 + i * 2;
      const range = v.getUint16(at);
      for (let c = start; c <= end && c < 0xffff; c++) {
        let g = range ? v.getUint16(at + range + (c - start) * 2) : c;
        if (g || !range) g = (g + delta) & 0xffff;
        if (g) cmap.set(c, g);
      }
    }
    const box = [0, 2, 4, 6].map((o) => (v.getInt16(tables.head + 36 + o) * 1000) / em);
    const up = (v.getInt16(tables.hhea + 4) * 1000) / em;
    const down = (v.getInt16(tables.hhea + 6) * 1000) / em;
    const cap = tables['OS/2'] ? (v.getInt16(tables['OS/2'] + 88) * 1000) / em : 700;
    return { name, cap, bytes: new Uint8Array(buffer), advance, cmap, box, up, down, used: new Map() };
  }

  /* ---------- small helpers ---------- */
  const latin = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
  const hex = (n) => n.toString(16).toUpperCase().padStart(4, '0');
  const utf16 = (s) => `<FEFF${[...Array(s.length).keys()].map((i) => hex(s.charCodeAt(i))).join('')}>`;
  const xml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  async function squeeze(bytes) {
    const out = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(out).arrayBuffer());
  }

  // Reads width and height from the frame header of a JPEG.
  function jpegSize(b) {
    for (let i = 2; i < b.length - 8; i += 2 + b[i + 2] * 256 + b[i + 3])
      if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b[i + 7] * 256 + b[i + 8], b[i + 5] * 256 + b[i + 6]];
    throw new Error('photo');
  }

  // Places everything on pages. This part is quick enough to run while someone types.
  function layout(doc, fontFiles) {
    const PAGE = doc.paper;
    const { margin: M, size: SIZE, lead: LEAD, gap: GAP, center: CENTER, head: HEAD, sec: SEC } = doc.look;
    // The column being filled. Designs with a side column switch between the two.
    const SIDE = doc.look.col ? 196 : 0;
    const onLeft = doc.look.col === 'left';
    const MAIN = { x: M, w: PAGE[0] - 2 * M };
    if (SIDE) {
      MAIN.x = onLeft ? SIDE + 28 : M;
      MAIN.w = PAGE[0] - SIDE - 28 - M;
    }
    const ASIDE = { x: (onLeft ? 0 : PAGE[0] - SIDE) + 22, w: SIDE - 44 };
    let X = MAIN.x;
    let WIDTH = MAIN.w;
    const BOTTOM = M;
    let LEFT = X + (HEAD === 'side' ? 16 : 0); // where the name and contact line start
    let HEAD_WIDTH = WIDTH - (LEFT - X);
    const TINT = `${rgb(doc.look.color)} rg`;
    const PALE = `${rgb(doc.look.pale)} rg`;
    const WHITE = '1 1 1 rg';
    let onColor = HEAD === 'band'; // white text on a color background
    let ink = INK;
    let tint = TINT;
    // A rectangle with round corners; a circle when the radius is half its size.
    const roundPath = (x, at, w, h, r) => {
      const k = r * 0.4477;
      const [l, b, e, t] = [x, at, x + w, at + h];
      const c = (...n) => `${n.map(f).join(' ')} c`;
      return `${f(l + r)} ${f(b)} m ${f(e - r)} ${f(b)} l ${c(e - k, b, e, b + k, e, b + r)} ${f(e)} ${f(t - r)} l ${c(e, t - k, e - k, t, e - r, t)} ${f(l + r)} ${f(t)} l ${c(l + k, t, l, t - k, l, t - r)} ${f(l)} ${f(b + r)} l ${c(l, b + k, l + k, b, l + r, b)} h`;
    };
    const roundBox = (x, at, w, h, r, fill = TINT) => `${fill} ${roundPath(x, at, w, h, r)} f`;
    const box = (x, at, w, h, fill = TINT) => `${fill} ${f(x)} ${f(at)} ${f(w)} ${f(h)} re f`;
    const rule = (x, at, w, weight) =>
      `${tint.replace('rg', 'RG')} ${weight} w ${f(x)} ${f(at)} m ${f(x + w)} ${f(at)} l S`;
    const F = {
      r: readFont(fontFiles.regular, `${fontFiles.name}-Regular`),
      b: readFont(fontFiles.bold, `${fontFiles.name}-Bold`),
    };
    const missing = new Set();
    const pages = [];
    const annots = [];
    const outline = [];
    let page;
    let pageNo = -1;
    let y;

    /* ---------- structure and marked content ---------- */
    const el = (type, parent, attrs = '') => {
      const e = { type, parent, attrs, kids: [] };
      parent?.kids.push(e);
      return e;
    };
    const root = el('Document', null);
    const toPage = (n) => {
      pages[n] ??= { ops: [], owners: [], annots: [] };
      page = pages[n];
      pageNo = n;
    };
    const addPage = () => {
      toPage(pageNo + 1);
      y = PAGE[1] - M;
    };
    const room = (h) => {
      if (y - h < BOTTOM) addPage();
    };
    const mark = (owner, ops) => {
      page.ops.push(`/${owner.type} <</MCID ${page.owners.length}>> BDC`, ...ops, 'EMC');
      owner.kids.push({ page: pageNo, mcid: page.owners.length });
      page.owners.push(owner);
    };
    const artifact = (ops, extra = '') =>
      page.ops.push(extra ? `/Artifact <<${extra}>> BDC` : '/Artifact BMC', ...ops, 'EMC');

    /* ---------- text ---------- */
    const glyphs = (s, font) => {
      const out = [];
      for (const ch of s.normalize('NFC')) {
        const c = ch.codePointAt(0);
        let g = F[font].cmap.get(c === 0x2011 ? 0x2d : c);
        let shown = ch;
        if (!g) {
          missing.add(ch);
          g = F[font].cmap.get(63);
          shown = '?';
        }
        if (!F[font].used.has(g)) F[font].used.set(g, shown);
        out.push(g);
      }
      return out;
    };
    const width = (s, font, size) =>
      glyphs(s, font).reduce((w, g) => w + F[font].advance(g), 0) * (size / 1000);
    const show = (s, font, size, x, at, color) =>
      `BT ${color} /F${font} ${f(size)} Tf 1 0 0 1 ${f(x)} ${f(at)} Tm <${glyphs(s, font).map(hex).join('')}> Tj ET`;

    // Breaks runs into lines of positioned pieces. Every line but the last keeps its closing space,
    // so words stay apart when the text is copied or read aloud.
    function wrap(runs, size, max) {
      const lines = [[]];
      let x = 0;
      for (const r of runs) {
        const font = r.bold || r.kind === 'blank' ? 'b' : 'r';
        for (let word of r.t.replace(/\s+/g, ' ').match(/ |[^ ]+/g) ?? []) {
          let w = width(word, font, size);
          if (word !== ' ' && x + w > max && x > 0) {
            // Move glued pieces, such as "[" plus an answer, down with the word they belong to.
            const line = lines.at(-1);
            let cut = line.length;
            while (cut > 0 && line[cut - 1].t !== ' ') cut--;
            const carry = cut > 0 ? line.splice(cut) : [];
            lines.push([]);
            x = 0;
            for (const c of carry) {
              lines.at(-1).push({ ...c, x });
              x += c.w;
            }
          }
          while (word.length > 1 && x + w > max) {
            let n = word.length - 1;
            while (n > 1 && x + width(word.slice(0, n), font, size) > max) n--;
            const head = word.slice(0, n);
            lines.at(-1).push({ t: head, font, x, w: width(head, font, size), link: r.link });
            lines.push([]);
            x = 0;
            word = word.slice(n);
            w = width(word, font, size);
          }
          lines.at(-1).push({ t: word, font, x, w, link: r.link });
          x += w;
        }
      }
      return lines;
    }
    // Joins neighbouring pieces of one style, then draws a line.
    const paint = (line, size, x, at, color) => {
      const joined = [];
      for (const p of line) {
        const last = joined.at(-1);
        if (last && last.font === p.font) last.t += p.t;
        else joined.push({ ...p });
      }
      return joined.map((p) => show(p.t, p.font, size, x + p.x, at, color));
    };
    const lineWidth = (line) => {
      const shown = line.at(-1)?.t === ' ' ? line.slice(0, -1) : line;
      return shown.length ? shown.at(-1).x + shown.at(-1).w : 0;
    };
    function flow(owner, runs, { size = SIZE, lead = LEAD, x = X, max = WIDTH, color = ink, center } = {}) {
      for (const line of wrap(runs, size, max)) {
        room(size * lead);
        y -= size * lead;
        const left = center ? x + (max - lineWidth(line)) / 2 : x;
        if (line.length) mark(owner, paint(line, size, left, y + size * 0.3, color));
      }
    }
    const height = (runs, max = WIDTH) => wrap(runs, SIZE, max).length * SIZE * LEAD;

    /* ---------- blocks ---------- */
    function contact(items) {
      const link = onColor ? '1 1 1' : BLUE;
      const size = Math.max(10, SIZE - 0.5);
      const gap = 20;
      const rows = [[]];
      for (const c of items) {
        // An item too wide for a line of its own breaks like any other text.
        const w = Math.min(width(c.t, 'r', size), HEAD_WIDTH);
        const row = rows.at(-1);
        const used = row.reduce((n, i) => n + i.w + gap, 0);
        if (row.length && (SIDE || used + w > HEAD_WIDTH)) rows.push([{ ...c, w }]);
        else row.push({ ...c, w });
      }
      const p = el('P', root);
      for (const row of rows) {
        const total = row.reduce((n, i) => n + i.w, 0) + gap * (row.length - 1);
        let x = CENTER ? X + (WIDTH - total) / 2 : LEFT;
        const top = y;
        let low = y;
        row.forEach((c, i) => {
          if (i) {
            const bar = x - gap / 2;
            artifact([
              `${onColor ? '1 1 1' : '0.45 0.45 0.5'} RG 0.7 w ${f(bar)} ${f(top - size * 1.25)} m ${f(bar)} ${f(top - size * 0.45)} l S`,
            ]);
          }
          y = top;
          const owner = c.url ? el('Link', p) : p;
          const quads = [];
          for (const line of wrap([{ t: c.t }], size, HEAD_WIDTH)) {
            y -= size * 1.5;
            const at = y + size * 0.3;
            const last = line.at(-1);
            line[line.length - 1] = { ...last, t: `${last.t} ` }; // keeps items apart when read aloud
            mark(owner, paint(line, size, x, at, c.url ? `${link} rg` : onColor ? WHITE : ink));
            if (c.url) {
              const x1 = x + lineWidth(line);
              artifact([`${link} RG 0.6 w ${f(x)} ${f(at - 1.8)} m ${f(x1)} ${f(at - 1.8)} l S`]);
              quads.push([x, at - 3, x1, at + size * 0.85]);
            }
          }
          if (c.url) {
            const a = { page: pageNo, url: c.url, title: `${c.about}: ${c.t}`, quads, owner };
            owner.kids.push({ annot: a });
            annots.push(a);
            page.annots.push(a);
          }
          low = Math.min(low, y);
          x += c.w + gap;
        });
        y = low;
      }
    }
    function heading(text, need) {
      const size = doc.look.h * (SIZE / 11);
      const inset = { solid: 8, tint: 8, side: 11, pill: 10 }[SEC] ?? 0;
      const max = WIDTH - inset * 2;
      // A long heading, such as a job title in a letter, can take more than one line.
      const tall = wrap([{ t: text, bold: true }], size, max).length * size * 1.3;
      const line = size * 1.3;
      const padded = ['solid', 'tint', 'both', 'over', 'pill'].includes(SEC) ? 7 : 0;
      room(GAP + tall + padded + 6 + need);
      y -= GAP;
      outline.push({ title: text, page: pageNo, y: y + 2 });
      const w = Math.min(width(text, 'b', size), max);
      const top = y;
      if (SEC === 'solid' || SEC === 'tint') {
        artifact([box(X, top - tall - 5, WIDTH, tall + 5, SEC === 'solid' ? TINT : PALE)]);
        y -= 2.5;
      }
      if (SEC === 'pill') {
        artifact([roundBox(X, top - tall - 5, w + 20, tall + 5, (line + 5) / 2)]);
        y -= 2.5;
      }
      if (SEC === 'side') artifact([box(X, top - tall + 1, 4, tall - 1)]);
      if (SEC === 'over' || SEC === 'both') {
        artifact([rule(X, top, WIDTH, SEC === 'over' ? 1.4 : 0.7)]);
        y -= SEC === 'over' ? 4 : 2;
      }
      if (SEC === 'flank') {
        const side = (WIDTH - w) / 2 - 12;
        const at = top - line + size * 0.62;
        if (side > 8) artifact([rule(X, at, side, 0.8), rule(X + WIDTH - side, at, side, 0.8)]);
      }
      flow(el('H2', root), [{ t: text, bold: true }], {
        size,
        lead: 1.3,
        x: X + inset,
        max,
        color: SEC === 'solid' || SEC === 'pill' ? WHITE : tint,
        center: doc.look.centerSec,
      });
      if (['solid', 'tint', 'pill'].includes(SEC)) y -= 2.5;
      if (SEC === 'under' || SEC === 'both') {
        y -= 2;
        artifact([rule(X, y, WIDTH, SEC === 'both' ? 0.7 : 0.8)]);
      }
      if (SEC === 'thick' || SEC === 'short') {
        y -= 3.5;
        artifact([box(X, y, SEC === 'thick' ? WIDTH : 42, SEC === 'thick' ? 2 : 3, tint)]);
      }
      y -= 4;
    }
    const INDENT = 14;
    function bullets(items) {
      const l = el('L', root, '/A <</O /List /ListNumbering /Disc>>');
      for (const item of items) {
        const h = height(item, WIDTH - INDENT);
        if (h < SIZE * LEAD * 6) room(h);
        else room(SIZE * LEAD * 2);
        const li = el('LI', l);
        mark(el('Lbl', li), [show('• ', 'b', SIZE, X + 2, y - SIZE * LEAD + SIZE * 0.3, ink)]);
        flow(el('LBody', li), item, { x: X + INDENT, max: WIDTH - INDENT });
        y -= SIZE * 0.14;
      }
    }
    const entryNeed = (e) => {
      const dw = e.dates ? width(e.dates, 'r', SIZE) + 16 : 0;
      const first = e.bullets[0] ? Math.min(height(e.bullets[0], WIDTH - INDENT), SIZE * LEAD * 5) : 0;
      return (
        wrap(
          e.title.map((r) => ({ ...r, bold: true })),
          SIZE,
          WIDTH - dw,
        ).length *
          SIZE *
          LEAD +
        (e.org.length ? height(e.org) : 0) +
        (e.note.length ? height(e.note) : 0) +
        first
      );
    };
    // Title and dates share a line on paper. In the reading order, dates follow the employer.
    function entry(e) {
      const dw = e.dates ? width(e.dates, 'r', SIZE) + 16 : 0;
      const title = e.title.map((r) => ({ ...r, bold: true }));
      room(Math.min(entryNeed(e), 300));
      const first = y - SIZE * LEAD + SIZE * 0.3;
      const start = pageNo;
      flow(el('H3', root), title, { max: WIDTH - dw });
      if (e.org.length) flow(el('P', root), e.org);
      if (e.dates) {
        const at = pageNo === start ? first : y;
        mark(el('P', root), [show(`${e.dates} `, 'r', SIZE, X + WIDTH - dw + 16, at, ink)]);
      }
      if (e.note.length) flow(el('P', root), e.note);
      if (e.bullets.length) {
        y -= SIZE * 0.15;
        bullets(e.bullets);
      }
    }

    /* ---------- the document ---------- */
    addPage();
    const FULL = HEAD === 'band' || HEAD === 'tint';
    const PIC = doc.photo || doc.initials ? doc.look.pic : '';
    const picSize = { left: 78, right: 78, top: 88, side: 108, edge: 132 }[PIC] ?? 0;
    if (PIC === 'left' || PIC === 'right' || PIC === 'edge') {
      HEAD_WIDTH -= picSize + (PIC === 'edge' ? 20 - M : 18);
      if (PIC === 'left') LEFT += picSize + 18;
    }
    if (FULL) y = PAGE[1] - 30;
    if (HEAD === 'strip') {
      artifact([box(0, PAGE[1] - 14, PAGE[0], 14)]);
      y = PAGE[1] - Math.max(M - 8, 40);
    }
    if (HEAD === 'double') {
      artifact([rule(X, y, WIDTH, 1.6), rule(X, y - 3, WIDTH, 0.6)]);
      y -= 9;
    }
    const headTop = y;
    if (PIC === 'top') y -= picSize + 8;

    // Draws the photo, or a badge with initials, with its top left corner at x, top.
    const picture = (x, top, w, h = w, r = w / 2) => {
      if (!doc.photo) {
        const size = w * 0.38;
        const tw = width(doc.initials, 'b', size);
        const [back, front] = onColor ? [WHITE, TINT] : [TINT, WHITE];
        artifact([
          roundBox(x, top - h, w, h, r, back),
          show(doc.initials, 'b', size, x + (w - tw) / 2, top - h / 2 - size * 0.35, front),
        ]);
        return;
      }
      // The photo is square. It covers the space, and the path trims the rest.
      const side = Math.max(w, h);
      const figure = el(
        'Figure',
        root,
        `/Alt ${utf16(doc.photo.alt)} /A <</O /Layout /Placement /Block /BBox [${[x, top - h, x + w, top].map(f).join(' ')}]>>`,
      );
      const path = r ? roundPath(x, top - h, w, h, r) : `${f(x)} ${f(top - h)} ${f(w)} ${f(h)} re`;
      mark(figure, [
        `q ${path} W n ${f(side)} 0 0 ${f(side)} ${f(x + (w - side) / 2)} ${f(top - h / 2 - side / 2)} cm /Ph Do Q`,
      ]);
      page.photo = true;
    };

    outline.push({ title: doc.name.map((r) => r.t).join(''), page: 0, y: PAGE[1] });
    flow(
      el('H1', root),
      [...doc.name.map((r) => ({ ...r, bold: true })), ...(doc.creds ? [{ t: `, ${doc.creds}` }] : [])],
      {
        size: doc.look.name,
        lead: 1.2,
        x: LEFT,
        max: HEAD_WIDTH,
        color: onColor ? WHITE : TINT,
        center: CENTER,
      },
    );

    // Switches between the main and side columns.
    const use = (column) => {
      const aside = column === ASIDE;
      ({ x: X, w: WIDTH } = column);
      LEFT = X;
      HEAD_WIDTH = WIDTH;
      onColor = aside && doc.look.fill === 'solid';
      ink = onColor ? WHITE : INK;
      tint = onColor ? WHITE : TINT;
    };
    let asideY = 0;
    if (SIDE) {
      const mainY = y;
      use(ASIDE);
      y = PAGE[1] - M;
      const at = y;
      if (PIC) y -= picSize + 12;
      if (doc.contact.length) contact(doc.contact);
      if (PIC) picture(X + (WIDTH - picSize) / 2, at, picSize);
      asideY = y;
      use(MAIN);
      y = mainY;
    } else {
      if (doc.contact.length) {
        y -= 3;
        contact(doc.contact);
      }
      if (PIC === 'left' || PIC === 'right') {
        const text = headTop - y;
        y = Math.min(y, headTop - picSize);
        const top = headTop - Math.max(0, (text - picSize) / 2);
        picture(PIC === 'left' ? LEFT - picSize - 18 : X + WIDTH - picSize, top, picSize);
      }
      if (PIC === 'top') picture(X + (WIDTH - picSize) / 2, headTop, picSize);
    }
    if (FULL) {
      // The band goes behind the text, so it is drawn first on the page.
      y -= 18;
      if (PIC === 'edge') y = Math.min(y, PAGE[1] - picSize);
      page.ops.unshift('/Artifact BMC', box(0, y, PAGE[0], PAGE[1] - y, onColor ? TINT : PALE), 'EMC');
      if (PIC === 'edge') picture(PAGE[0] - picSize, PAGE[1], picSize, PAGE[1] - y, 0);
      y -= 4;
    }
    if (HEAD === 'double') {
      y -= 8;
      artifact([rule(X, y, WIDTH, 0.6), rule(X, y - 3, WIDTH, 1.6)]);
      y -= 5;
    }
    if (HEAD === 'rule') {
      y -= 8;
      artifact([box(X, y, WIDTH, 2.5)]);
    }
    if (HEAD === 'side') artifact([box(X, y, 5, headTop - y - 4)]);

    // A line with a dot beside each job. It carries on if the job runs to the next page.
    function dotted(e, last) {
      const from = X;
      const wide = WIDTH;
      X += 18;
      WIDTH -= 18;
      room(Math.min(entryNeed(e), 300));
      const top = y - SIZE * LEAD + SIZE * 0.62;
      const start = pageNo;
      entry(e);
      const stop = y - (last ? 0 : GAP * 0.6);
      const end = pageNo;
      for (let n = start; n <= end; n++) {
        toPage(n);
        const a = n === start ? top : PAGE[1] - M;
        const b = n === end ? Math.max(stop, BOTTOM) : BOTTOM;
        artifact([`${tint.replace('rg', 'RG')} 1.2 w ${f(from + 4)} ${f(a)} m ${f(from + 4)} ${f(b)} l S`]);
        if (n === start) artifact([roundBox(from, top - 4, 8, 8, 4, tint)]);
      }
      X = from;
      WIDTH = wide;
    }
    function section(s) {
      // Keep a heading with its first job, and keep short sections whole.
      const all = [
        ...(s.paras ?? []),
        ...(s.items ?? []),
        ...(s.groups ?? []).map((g) => [{ t: g.k }, ...g.v]),
      ];
      const rest = all.reduce((n, r) => n + height(r, WIDTH - INDENT) + 2, 0);
      heading(s.h, Math.min(s.entries ? entryNeed(s.entries[0]) : rest, 200));
      for (const p of s.paras ?? []) flow(el('P', root), p);
      (s.entries ?? []).forEach((e, i) => {
        if (i) y -= GAP * 0.6;
        if (doc.look.line) dotted(e, i === s.entries.length - 1);
        else entry(e);
      });
      for (const g of s.groups ?? []) {
        flow(el('P', root), [...(g.k ? [{ t: `${g.k}: `, bold: true }] : []), ...g.v]);
        y -= SIZE * 0.14;
      }
      if (s.items) bullets(s.items);
    }
    function letter(l) {
      const gap = SIZE * 0.8;
      y -= GAP;
      const line = (runs, type = 'P') => flow(el(type, root), runs);
      line([{ t: l.date }]);
      y -= gap;
      l.to.forEach((t) => line(t));
      heading(l.subject.map((r) => r.t).join(''), SIZE * LEAD * 3);
      y -= 2;
      for (const p of [l.greeting, ...l.paras]) {
        const h = height(p);
        room(h < SIZE * LEAD * 5 ? h : SIZE * LEAD * 2);
        line(p);
        y -= gap;
      }
      room(SIZE * LEAD * 3);
      line([{ t: l.sign }]);
      y -= gap;
      line(l.name.map((r) => ({ ...r, bold: true })));
    }
    if (doc.letter) letter(doc.letter);
    const inAside = (s) => SIDE > 0 && Resume.ASIDE.includes(s.id);
    doc.sections.filter((s) => !inAside(s)).forEach(section);
    if (SIDE) {
      const mainEnd = { n: pageNo, y };
      use(ASIDE);
      toPage(0);
      y = asideY;
      doc.sections.filter(inAside).forEach(section);
      if (pageNo < mainEnd.n || (pageNo === mainEnd.n && mainEnd.y < y)) y = mainEnd.y;
      use(MAIN);
      for (const p of pages)
        p.ops.unshift(
          '/Artifact BMC',
          box(onLeft ? 0 : PAGE[0] - SIDE, 0, SIDE, PAGE[1], doc.look.fill === 'solid' ? TINT : PALE),
          'EMC',
        );
    }
    const fill = (PAGE[1] - M - y) / (PAGE[1] - M - BOTTOM);
    if (pages.length > 1)
      pages.forEach((p, i) => {
        page = p;
        const label = `Page ${i + 1} of ${pages.length}`;
        let who = doc.title;
        while (who.length > 1 && width(who, 'r', 9) > WIDTH - 90) who = who.slice(0, -1);
        artifact(
          [show(who, 'r', 9, X, 28, INK), show(label, 'r', 9, X + WIDTH - width(label, 'r', 9), 28, INK)],
          '/Type /Pagination /Subtype /Footer',
        );
      });
    return { F, missing: [...missing], pages, annots, outline, root, fill, PAGE };
  }
  const measure = (doc, fontFiles) => {
    const { pages, fill, missing } = layout(doc, fontFiles);
    return { pages: pages.length, fill, missing };
  };

  async function make(doc, fontFiles) {
    const { F, missing, pages, annots, outline, root, PAGE } = layout(doc, fontFiles);

    /* ---------- objects ---------- */
    const objects = [];
    const ref = (n) => `${n} 0 R`;
    const reserve = () => objects.push(null);
    const set = (n, body) => (objects[n - 1] = body);
    const add = (body) => objects.push(body);
    const stream = async (bytes, dict = '', raw = false) => {
      const data = raw ? bytes : await squeeze(bytes);
      return [
        `<<${dict}${raw ? '' : '/Filter /FlateDecode '}/Length ${data.length}>>\nstream\n`,
        data,
        '\nendstream',
      ];
    };

    const catalog = reserve();
    const tree = reserve();
    const pagesId = reserve();
    const pageIds = pages.map(reserve);
    const annotIds = annots.map(reserve);

    const fontIds = {};
    for (const [key, font] of Object.entries(F)) {
      const file = add(await stream(font.bytes, `/Length1 ${font.bytes.length} `));
      const flags = fontFiles.serif ? 34 : 32;
      const desc = add(
        `<</Type /FontDescriptor /FontName /${font.name} /Flags ${flags} /FontBBox [${font.box.map(f).join(' ')}] /ItalicAngle 0 /Ascent ${f(font.up)} /Descent ${f(font.down)} /CapHeight ${f(font.cap)} /StemV ${key === 'b' ? 140 : 85} /FontFile2 ${ref(file)}>>`,
      );
      const used = [...font.used].sort((a, b) => a[0] - b[0]);
      const cid = add(
        `<</Type /Font /Subtype /CIDFontType2 /BaseFont /${font.name} /CIDSystemInfo <</Registry (Adobe) /Ordering (Identity) /Supplement 0>> /FontDescriptor ${ref(desc)} /DW 1000 /W [${used.map(([g]) => `${g} [${f(font.advance(g))}]`).join(' ')}] /CIDToGIDMap /Identity>>`,
      );
      const chunks = [];
      for (let i = 0; i < used.length; i += 100) {
        const part = used.slice(i, i + 100);
        chunks.push(
          `${part.length} beginbfchar\n${part.map(([g, ch]) => `<${hex(g)}> <${[...Array(ch.length).keys()].map((k) => hex(ch.charCodeAt(k))).join('')}>`).join('\n')}\nendbfchar`,
        );
      }
      const uni = add(
        await stream(
          latin(
            `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${chunks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`,
          ),
        ),
      );
      fontIds[key] = add(
        `<</Type /Font /Subtype /Type0 /BaseFont /${font.name} /Encoding /Identity-H /DescendantFonts [${ref(cid)}] /ToUnicode ${ref(uni)}>>`,
      );
    }

    let photoId = 0;
    if (doc.photo) {
      const jpeg = Uint8Array.from(atob(doc.photo.data.split(',')[1]), (c) => c.charCodeAt(0));
      const [w, h] = jpegSize(jpeg);
      photoId = add([
        `<</Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length}>>\nstream\n`,
        jpeg,
        '\nendstream',
      ]);
    }

    // structure elements
    const all = [];
    const walk = (e) => {
      e.id = reserve();
      all.push(e);
      e.kids.forEach((k) => k.type && walk(k));
    };
    walk(root);
    for (const e of all) {
      const kids = e.kids.map((k) =>
        k.type
          ? ref(k.id)
          : k.annot
            ? `<</Type /OBJR /Pg ${ref(pageIds[k.annot.page])} /Obj ${ref(annotIds[annots.indexOf(k.annot)])}>>`
            : `<</Type /MCR /Pg ${ref(pageIds[k.page])} /MCID ${k.mcid}>>`,
      );
      set(
        e.id,
        `<</Type /StructElem /S /${e.type} /P ${ref(e.parent?.id ?? tree)} ${e.attrs} /K [${kids.join(' ')}]>>`,
      );
    }
    const nums = [
      ...pages.map((p, i) => `${i} [${p.owners.map((o) => ref(o.id)).join(' ')}]`),
      ...annots.map((a, i) => `${pages.length + i} ${ref(a.owner.id)}`),
    ];
    const parentTree = add(`<</Nums [${nums.join(' ')}]>>`);
    set(
      tree,
      `<</Type /StructTreeRoot /K [${ref(root.id)}] /ParentTree ${ref(parentTree)} /ParentTreeNextKey ${nums.length}>>`,
    );

    annots.forEach((a, i) => {
      const xs = a.quads.flatMap((q) => [q[0], q[2]]);
      const ys = a.quads.flatMap((q) => [q[1], q[3]]);
      set(
        annotIds[i],
        `<</Type /Annot /Subtype /Link /Rect [${[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(f).join(' ')}] /QuadPoints [${a.quads.map(([l, b, r, t]) => [l, t, r, t, l, b, r, b].map(f).join(' ')).join(' ')}] /Border [0 0 0] /F 4 /P ${ref(pageIds[a.page])} /Contents ${utf16(a.title)} /A <</S /URI /URI (${a.url.replace(/[\\()]/g, '\\$&')})>> /StructParent ${pages.length + i}>>`,
      );
    });
    for (const [i, p] of pages.entries()) {
      const content = add(await stream(latin(p.ops.join('\n'))));
      set(
        pageIds[i],
        `<</Type /Page /Parent ${ref(pagesId)} /MediaBox [0 0 ${PAGE.join(' ')}] /Resources <</Font <</Fr ${ref(fontIds.r)} /Fb ${ref(fontIds.b)}>>${p.photo ? ` /XObject <</Ph ${ref(photoId)}>>` : ''}>> /Contents ${ref(content)} /StructParents ${i} /Tabs /S${p.annots.length ? ` /Annots [${p.annots.map((a) => ref(annotIds[annots.indexOf(a)])).join(' ')}]` : ''}>>`,
      );
    }
    set(pagesId, `<</Type /Pages /Kids [${pageIds.map(ref).join(' ')}] /Count ${pages.length}>>`);

    const outlineId = reserve();
    const marks = outline.map(reserve);
    outline.forEach((o, i) =>
      set(
        marks[i],
        `<</Title ${utf16(o.title)} /Parent ${ref(outlineId)} /Dest [${ref(pageIds[o.page])} /XYZ 0 ${f(o.y)} null]${i ? ` /Prev ${ref(marks[i - 1])}` : ''}${marks[i + 1] ? ` /Next ${ref(marks[i + 1])}` : ''}>>`,
      ),
    );
    set(
      outlineId,
      `<</Type /Outlines /First ${ref(marks[0])} /Last ${ref(marks.at(-1))} /Count ${marks.length}>>`,
    );

    const now = new Date().toISOString().slice(0, 19) + 'Z';
    const author = doc.author || 'Applicant';
    const meta = add(
      await stream(
        new TextEncoder().encode(`<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdfuaid="http://www.aiim.org/pdfua/ns/id/"><pdfuaid:part>1</pdfuaid:part><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xml(doc.title)}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>${xml(author)}</rdf:li></rdf:Seq></dc:creator><dc:language><rdf:Bag><rdf:li>en-US</rdf:li></rdf:Bag></dc:language><xmp:CreateDate>${now}</xmp:CreateDate><xmp:ModifyDate>${now}</xmp:ModifyDate></rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`),
        '/Type /Metadata /Subtype /XML ',
        true,
      ),
    );
    const pdfDate = `(D:${now.replace(/[-:TZ]/g, '')}Z)`;
    const info = add(
      `<</Title ${utf16(doc.title)} /Author ${utf16(author)} /CreationDate ${pdfDate} /ModDate ${pdfDate}>>`,
    );
    set(
      catalog,
      `<</Type /Catalog /Pages ${ref(pagesId)} /Lang (en-US) /MarkInfo <</Marked true>> /StructTreeRoot ${ref(tree)} /ViewerPreferences <</DisplayDocTitle true>> /Outlines ${ref(outlineId)} /Metadata ${ref(meta)}>>`,
    );

    /* ---------- file ---------- */
    const parts = [Uint8Array.from([...latin('%PDF-1.7\n%'), 226, 227, 207, 211, 10])];
    const offsets = [];
    let at = parts[0].length;
    const put = (piece) => {
      const bytes = typeof piece === 'string' ? latin(piece) : piece;
      parts.push(bytes);
      at += bytes.length;
    };
    objects.forEach((o, i) => {
      offsets.push(at);
      put(`${i + 1} 0 obj\n`);
      for (const piece of [o].flat()) put(piece);
      put('\nendobj\n');
    });
    const start = at;
    const id = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    put(
      `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objects.length + 1} /Root ${ref(catalog)} /Info ${ref(info)} /ID [<${id}> <${id}>]>>\nstartxref\n${start}\n%%EOF\n`,
    );
    return { blob: new Blob(parts, { type: 'application/pdf' }), missing, pages: pages.length };
  }
  return { make, measure };
})();
