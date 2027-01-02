'use strict';
// Pages, forms, live preview and downloads. data.js, resume.js, docx.js and pdf.js load first.
{
  document.getElementById('no-js').remove();
  const TITLE = document.title;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ROLE = Object.fromEntries(ROLES.map((r) => [r.id, r]));
  const { ENTRIES, SECTIONS } = Resume;
  const NOTE = 'target="_blank" rel="noopener"';
  const NEW_TAB = '<span class="vh"> (opens in a new tab)</span>';

  /* ---------- saved work ---------- */
  const KEY = 'ph-resume-studio-v1';
  let S = { resumes: [] };
  let stored = true;
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      S = { resumes: (Array.isArray(raw.resumes) ? raw.resumes : []).map((r) => Resume.clean(r)) };
    } catch {}
  };
  read();
  const save = () => {
    if (current) current.t = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      stored = true;
    } catch {
      stored = false;
    }
  };
  let sayTimer;
  const say = (t) => {
    clearTimeout(sayTimer);
    $('say').textContent = '';
    sayTimer = setTimeout(() => ($('say').textContent = t), 80);
  };

  let view = '';
  let current = null;
  let step = 1;
  let opened = new Set(); // jobs that are unfolded, such as "work.0"

  let mode = 'build'; // which document is open: build is the resume, letter is its cover letter

  const RESUME_STEPS = [
    ['Contact', () => contactStep()],
    ['Summary', () => summaryStep()],
    ['Experience', () => entriesStep('work', 'Start with your current or latest job.')],
    ['Education and licenses', () => educationStep()],
    ['Skills', () => skillsStep()],
    ['More sections', () => moreStep()],
    ['Match a posting', () => matchStep()],
    ['Design', () => designStep()],
    ['Review and download', () => reviewStep()],
  ];
  const LETTER_STEPS = [
    ['Job and employer', () => employerStep()],
    ['Opening', () => openingStep()],
    ['Your evidence', () => proofStep()],
    ['Why them, and closing', () => fitStep()],
    ['Design', () => designStep()],
    ['Review and download', () => letterReview()],
  ];
  const steps = () => (mode === 'letter' ? LETTER_STEPS : RESUME_STEPS);
  const docNow = () => (mode === 'letter' ? Resume.letter(current) : Resume.build(current));
  const LETTER_STEP_OF = { open: 2, proof: 3, fit: 4, close: 4, sign: 4 }; // the rest are on step 1
  const STEP_OF = {
    basics: 1,
    summary: 2,
    work: 3,
    edu: 4,
    certs: 4,
    skills: 5,
    langs: 5,
    respond: 6,
    projects: 6,
    vol: 6,
    pubs: 6,
    style: 8,
    font: 8,
    photo: 8,
  };
  // Where to go to edit a field, staying in the document that's open when it can be edited there.
  const linkTo = (f) => {
    const [part, key] = f.split('.');
    if (part === 'letter') return `./#letter/${current.id}/${LETTER_STEP_OF[key] ?? 1}/${f}`;
    if (mode === 'letter' && part === 'basics') return `./#letter/${current.id}/1/${f}`;
    if (mode === 'letter' && STEP_OF[part] === 8) return `./#letter/${current.id}/5/${f}`;
    return `./#build/${current.id}/${STEP_OF[part]}/${f}`;
  };

  /* ---------- reading and writing fields by path, such as work.0.bullets.2 ---------- */
  const fid = (path) => `f-${path.replaceAll('.', '-')}`;
  const get = (path) => path.split('.').reduce((o, k) => o?.[k], current);
  const set = (path, v) => {
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((o, k) => o[k], current)[last] = v;
  };

  const marked = (t) => esc(t).replace(/\[[^\]]+\]/g, '<span class="blank">$&</span>');

  /* ---------- form pieces ---------- */
  function input(path, label, { help = '', type = 'text', auto = '', wide = false, more = '' } = {}) {
    const id = fid(path);
    const by = help ? ` aria-describedby="${id}-h"` : '';
    return `<div class="q${wide ? ' wide' : ''}"><label for="${id}">${esc(label)}</label>${help ? `<p class="help" id="${id}-h">${esc(help)}</p>` : ''}<input id="${id}" data-f="${path}" type="${type}" value="${esc(get(path))}" autocomplete="${auto || 'off'}"${by}${more}></div>`;
  }
  const area = (path, label, { help = '', rows = 4 } = {}) => {
    const id = fid(path);
    return `<div class="q"><label for="${id}">${esc(label)}</label>${help ? `<p class="help" id="${id}-h">${esc(help)}</p>` : ''}<textarea id="${id}" data-f="${path}" rows="${rows}"${help ? ` aria-describedby="${id}-h"` : ''}>${esc(get(path))}</textarea></div>`;
  };
  const pick = (path, label, options) =>
    `<div class="q"><label for="${fid(path)}">${esc(label)}</label><select id="${fid(path)}" data-f="${path}">${options
      .map(
        ([v, t]) =>
          `<option value="${esc(v)}"${String(get(path)) === String(v) ? ' selected' : ''}>${esc(t)}</option>`,
      )
      .join('')}</select></div>`;
  const choice = (path, label, options, cls = '') =>
    `<fieldset class="q ${cls}" id="${fid(path)}"><legend>${esc(label)}</legend>${options
      .map(
        ([v, t, color]) =>
          `<label class="opt"><input type="radio" name="${fid(path)}" data-f="${path}" value="${esc(v)}"${String(get(path)) === String(v) ? ' checked' : ''}>${color ? `<span class="swatch" style="background:${color}"></span>` : ''}<span>${esc(t)}</span></label>`,
      )
      .join('')}</fieldset>`;
  function date(path, label) {
    const [y = '', m = ''] = String(get(path)).split('-');
    const id = fid(path);
    return `<fieldset class="q date"><legend>${label}</legend><div><div><label class="vh" for="${id}">${label} month</label><select id="${id}" data-d="${path}"><option value="">Month</option>${Resume.MONTHS.map(
      (name, i) => {
        const v = String(i + 1).padStart(2, '0');
        return `<option value="${v}"${v === m ? ' selected' : ''}>${name}</option>`;
      },
    ).join(
      '',
    )}</select></div><div><label class="vh" for="${id}-y">${label} year</label><input id="${id}-y" data-d="${path}" type="text" inputmode="numeric" maxlength="4" placeholder="Year" value="${esc(y)}" autocomplete="off"></div></div></fieldset>`;
  }
  const ICON = { up: 'm4 11 5-5 5 5', down: 'm4 7 5 5 5-5', drop: 'm4 4 10 10M14 4 4 14' };
  const tool = (act, path, label, off = false) =>
    `<button type="button" data-act="${act}" data-p="${path}" id="${act}-${path.replaceAll('.', '-')}"${off ? ' disabled' : ''}><span class="vh">${esc(label)}</span><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="${ICON[act]}"/></svg></button>`;
  const button = (act, path, label, cls = '') =>
    `<button type="button" class="${cls}" data-act="${act}" data-p="${path}" id="${act}-${path.replaceAll('.', '-')}">${label}</button>`;
  const moves = (path, i, n, what) =>
    `<div class="row">${n > 1 ? `<button type="button" data-act="up" data-p="${path}" id="up-${path.replaceAll('.', '-')}"${i ? '' : ' disabled'}>Move up<span class="vh"> ${esc(what)}</span></button><button type="button" data-act="down" data-p="${path}" id="down-${path.replaceAll('.', '-')}"${i < n - 1 ? '' : ' disabled'}>Move down<span class="vh"> ${esc(what)}</span></button>` : ''}<button type="button" class="link" data-act="remove" data-p="${path}">Remove<span class="vh"> ${esc(what)}</span></button></div>`;

  /* ---------- steps ---------- */
  const details = () =>
    `<div class="grid">${input('basics.name', 'Your name', { auto: 'name' })}${input('basics.creds', 'Letters after your name', { help: 'For example, MPH, RN' })}${input('basics.email', 'Email', { type: 'email', auto: 'email' })}${input('basics.phone', 'Phone', { type: 'tel', auto: 'tel' })}${input('basics.city', 'City and state', { help: 'Leave out your street address' })}${input('basics.link', 'LinkedIn or website', { type: 'text', auto: 'url', help: 'Optional', more: ' inputmode="url"' })}</div>`;
  const contactStep = () =>
    `${pick('setting', 'Where are you applying?', Object.entries(Resume.SETTINGS))}${
      current.setting === 'federal'
        ? '<p class="tip">USAJOBS accepts resumes of two pages or less. Each job needs its start and end month and the hours you worked per week. We’ll check for both.</p>'
        : ''
    }${details()}
${input('name', 'What should we call this resume?', { help: 'Only you see this. It helps if you keep one for each job.' })}`;

  function summaryStep() {
    const role = ROLE[current.role];
    return `${role ? `<div class="tip"><h3>What to show for ${esc(role.a)}</h3><ul class="ticks">${role.show.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}${area('summary', 'Summary', { help: 'Two to four sentences: who you are, what you’re best at, and who you’ve served.', rows: 6 })}${role && !current.summary.trim() ? `<div class="row">${button('starter', 'summary', 'Start with a template')}</div>` : ''}`;
  }

  const entryName = (e) => [e.title, e.org].map(Resume.tidy).filter(Boolean).join(', ');
  const WHAT = { work: 'job', respond: 'response', projects: 'project', vol: 'volunteer role' };
  function entryForm(kind, e, i, n) {
    const p = `${kind}.${i}`;
    const what = entryName(e) || `new ${WHAT[kind]}`;
    const title = {
      work: 'Job title',
      respond: 'Your role',
      projects: 'Your role or the project name',
      vol: 'Your role',
    };
    const org = {
      work: 'Employer',
      respond: 'Incident or organization',
      projects: 'Organization or school',
      vol: 'Organization',
    };
    const count = e.bullets.length;
    return `<details class="entry" data-entry="${p}"${opened.has(p) ? ' open' : ''}><summary id="s-${kind}-${i}">${esc(entryName(e) || `New ${WHAT[kind]}`)}</summary><div>
<div class="grid">${input(`${p}.title`, title[kind])}${input(`${p}.org`, org[kind])}${input(`${p}.place`, 'City and state')}${kind === 'work' && current.setting === 'federal' ? `${input(`${p}.hours`, 'Hours per week')}${input(`${p}.grade`, 'Federal series and grade', { help: 'Only for federal jobs, such as GS-0601-11' })}` : ''}</div>
<div class="grid">${date(`${p}.start`, 'Start')}${e.now ? '' : date(`${p}.end`, 'End')}</div>
<label class="opt"><input type="checkbox" id="${fid(`${p}.now`)}" data-f="${p}.now"${e.now ? ' checked' : ''}><span>I do this now</span></label>
<p class="sub" id="h-${kind}-${i}">What you did</p><p class="help">Start with a verb and add a number. Press Enter for the next point, or paste a list.</p>
<ul class="points" aria-labelledby="h-${kind}-${i}">${e.bullets
      .map(
        (b, j) =>
          `<li><textarea id="${fid(`${p}.bullets.${j}`)}" data-f="${p}.bullets.${j}" data-point rows="2" aria-label="Point ${j + 1}, ${esc(what)}">${esc(b)}</textarea><div class="tools">${tool('up', `${p}.bullets.${j}`, `Move point ${j + 1} up`, j === 0)}${tool('down', `${p}.bullets.${j}`, `Move point ${j + 1} down`, j === count - 1)}${tool('drop', `${p}.bullets.${j}`, `Remove point ${j + 1}`)}</div></li>`,
      )
      .join('')}</ul>
<div class="row">${button('phrases', p, `Find wording<span class="vh"> for ${esc(what)}</span>`, 'go')}${button('point', p, `Add a point<span class="vh"> to ${esc(what)}</span>`)}</div>
${moves(p, i, n, what)}</div></details>`;
  }
  const entryList = (kind) =>
    `${current[kind].map((e, i, all) => entryForm(kind, e, i, all.length)).join('')}<div class="row">${button('add', kind, current[kind].length ? `Add another ${WHAT[kind]}` : `Add a ${WHAT[kind]}`, kind === 'work' && !current[kind].length ? 'go' : '')}</div>`;
  const entriesStep = (kind, lead) => `<p class="mut">${lead}</p>${entryList(kind)}`;

  const rowList = (kind, fields, what, name) =>
    `${current[kind]
      .map(
        (x, i, all) =>
          `<fieldset class="q"><legend>${esc(Resume.tidy(x[name]) || `New ${what}`)}</legend><div class="grid">${fields(`${kind}.${i}`)}</div>${moves(`${kind}.${i}`, i, all.length, Resume.tidy(x[name]) || `new ${what}`)}</fieldset>`,
      )
      .join('')}`;

  function educationStep() {
    const creds = (ROLE[current.role]?.creds ?? [])
      .map((id) => [id, CREDS[id]])
      .filter(([, c]) => !current.certs.some((x) => x.name.includes(c[0])));
    return `<h3>Education</h3>${rowList('edu', (p) => `${input(`${p}.degree`, 'Degree or program', { wide: true })}${input(`${p}.school`, 'School')}${input(`${p}.place`, 'City and state')}${input(`${p}.year`, 'Year finished', { help: 'Or “expected 2027”' })}${input(`${p}.note`, 'Honors, focus or capstone', { help: 'Optional' })}`, 'degree or program', 'degree')}
<div class="row">${button('add', 'edu', current.edu.length ? 'Add more education' : 'Add education')}</div>
<h3>Licenses and certifications</h3>${rowList('certs', (p) => `${input(`${p}.name`, 'Name', { wide: true })}${input(`${p}.org`, 'Issued by')}${input(`${p}.date`, 'Year earned', { help: 'Optional' })}${date(`${p}.exp`, 'Expires')}`, 'license or certification', 'name')}
<div class="row">${button('add', 'certs', 'Add a license or certification')}</div>
${creds.length ? `<p class="mut">Common for this job. Add the ones you hold.</p><div class="row">${creds.map(([id, c]) => button('cred', id, `Add ${esc(c[0])}<span class="vh">, ${esc(c[1])}</span>`)).join('')}</div>` : ''}`;
  }
  function skillsStep() {
    const role = ROLE[current.role];
    return `<p class="mut">Group your skills so they’re easy to scan. List only what you could talk about in an interview.</p>${rowList('skills', (p) => `${input(`${p}.k`, 'Group name')}${input(`${p}.v`, 'Skills, separated by commas', { wide: true })}`, 'skill group', 'k')}
<div class="row">${button('add', 'skills', 'Add a skill group')}${role && !current.skills.length ? button('starter', 'skills', `Start with skills for ${esc(role.a)}`) : ''}</div>
${area('langs', 'Languages', { help: 'One on each line, with how well you speak, read or write it.', rows: 2 })}`;
  }
  const moreStep = () =>
    `<p class="mut">Use only the sections that help. Empty ones don’t appear.</p>
<h3>${SECTIONS.projects}</h3><p class="help">Practicums, internships, capstones and special projects.</p>${entryList('projects')}
<h3>${SECTIONS.respond}</h3><p class="help">Outbreaks, disasters, clinics and exercises where you had a role.</p>${entryList('respond')}
<h3>${SECTIONS.vol}</h3><p class="help">Medical Reserve Corps, boards, mutual aid and other unpaid work.</p>${entryList('vol')}
${area('pubs', SECTIONS.pubs, { help: 'One on each line.', rows: 3 })}`;

  const matchStep = () =>
    `${area('posting', 'Paste the job posting', { help: 'It stays in your browser. We look for public health skills, tools and credentials.', rows: 8 })}<div id="match"></div>`;
  function drawMatch() {
    if (!$('match')) return;
    if (!current.posting.trim()) return ($('match').innerHTML = '');
    const { have, miss } = Resume.match(current);
    const chips = (list) => `<ul class="chips">${list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
    $('match').innerHTML =
      have.length + miss.length
        ? `<p role="status"><strong>Your resume mentions ${have.length} of the ${have.length + miss.length} terms we found.</strong></p>${miss.length ? `<h3>In the posting, not in your resume</h3><p class="mut">Add one only if it’s true for you, in the posting’s words.</p>${chips(miss)}` : ''}${have.length ? `<h3>In both</h3>${chips(have)}` : ''}<p class="mut">This is a word check, not a score. Read the posting’s duties and required qualifications yourself too.</p>`
        : '<p role="status">We didn’t find terms we know in that text. Paste the duties and qualifications.</p>';
  }

  // A small picture of each design, drawn with the same styles as the preview.
  const sketch = (look, id) => {
    const { cls, css } = Resume.paper(look);
    const lines = (n) => '<span class="ln"></span>'.repeat(n);
    const section = (title, n) =>
      `<span class="r-h"><span>${title}</span></span>${look.line && n > 2 ? `<span class="r-entry">${lines(n)}</span>` : lines(n)}`;
    const name = '<span class="r-name">Jo Rivera</span>';
    const photo = Resume.GROUPS[0][1].concat('sidebar', 'split', 'column').includes(id);
    const pic = !photo
      ? ''
      : look.mono
        ? '<span class="r-pic r-mono">JR</span>'
        : '<span class="r-pic"><svg viewBox="0 0 40 40" preserveAspectRatio="xMidYMax slice"><path d="M0 0h40v40H0z" fill="#d5dae6"/><circle cx="20" cy="16" r="8" fill="#7d879f"/><path d="M4 42c0-22 32-22 32 0z" fill="#7d879f"/></svg></span>';
    const body = look.col
      ? `<span class="r-cols"><span class="r-head">${name}</span><span class="r-aux">${pic}${lines(2)}</span><span class="r-main">${section('Experience', 6)}</span><span class="r-side">${section('Skills', 4)}</span></span>`
      : `<span class="r-head"><span>${name}<span class="ln"></span></span>${pic}</span>${section('Summary', 2)}${section('Experience', 4)}`;
    return `<span class="${cls} sketch" style="${css.replace(/--(tint|pale):[^;]+;/g, '')}" aria-hidden="true">${body}</span>`;
  };
  const designs = () =>
    `<fieldset class="q designs" id="f-style"><legend>Choose a design</legend><p class="help">A photo works with any of them. For online applications, one column is safer, because some hiring software mixes up two.</p>${Resume.GROUPS.map(
      ([title, ids]) =>
        `<h3>${title}</h3><div>${ids
          .map((k) => {
            const d = Resume.STYLES[k];
            return `<label>${sketch(d, k)}<span><input type="radio" name="f-style" data-f="style" value="${k}"${current.style === k ? ' checked' : ''}><b>${d.label}</b></span><small>${d.note}</small></label>`;
          })
          .join('')}</div>`,
    ).join('')}</fieldset>`;

  /* ---------- photo ---------- */
  const SLIDERS = [
    ['zoom', 'Zoom', 1, 3, 0.05],
    ['x', 'Left or right', 0, 100, 1],
    ['y', 'Up or down', 0, 100, 1],
  ];
  const photoBox = () => {
    const p = current.photo;
    const file = (label) =>
      `<span class="btn file"><label for="f-photo">${label}</label><input type="file" id="f-photo" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-h"></span>`;
    return `<fieldset class="q" id="photo-box"><legend>Photo (optional)</legend><p class="help" id="photo-h">${
      current.setting === 'federal'
        ? 'Leave this out for federal jobs. USAJOBS says not to include a photo.'
        : 'Many U.S. employers prefer resumes without one, to keep hiring fair. Add one only if it’s usual where you’re applying.'
    } Your photo stays in this browser.</p>${
      p
        ? `<div class="photo"><img src="${esc(p.out)}" alt="Your photo as it will appear" id="photo-now"><div>${SLIDERS.map(
            ([k, label, low, high, by]) =>
              `<label for="photo-${k}">${label}</label><input type="range" id="photo-${k}" data-crop="${k}" min="${low}" max="${high}" step="${by}" value="${p[k]}">`,
          ).join(
            '',
          )}</div></div><div class="row">${file('Change photo')}<button type="button" id="photo-off">Remove photo</button></div>`
        : `<div class="row">${file('Add a photo')}</div>`
    }<p id="photo-note" class="mut" role="status"></p></fieldset>`;
  };
  // Redrawing the picture on a canvas also drops hidden details such as where it was taken.
  function toJpeg(image, [sx, sy, sw, sh], w, h) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.86);
  }
  function crop(image, { x, y, zoom }) {
    const side = Math.min(image.width, image.height) / zoom;
    return toJpeg(
      image,
      [((image.width - side) * x) / 100, ((image.height - side) * y) / 100, side, side],
      480,
      480,
    );
  }
  const loadImage = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };
  async function addPhoto(file) {
    const r = current;
    try {
      const url = URL.createObjectURL(file);
      const image = await loadImage(url);
      const scale = Math.min(1, 900 / Math.max(image.width, image.height));
      const size = [image.width, image.height].map((n) => Math.max(1, Math.round(n * scale)));
      const src = toJpeg(image, [0, 0, image.width, image.height], ...size);
      URL.revokeObjectURL(url);
      // Faces are usually above the middle of a tall picture.
      const at = { x: 50, y: size[1] > size[0] ? 20 : 50, zoom: 1 };
      r.photo = { src, ...at, out: crop(await loadImage(src), at) };
      if (r !== current) return;
      save();
      redraw('photo-zoom');
      say('Photo added');
    } catch {
      $('photo-note').textContent = 'That picture could not be opened. Try a JPEG or PNG file.';
    }
  }
  let cropping = 0;
  async function adjustPhoto() {
    const p = current.photo;
    const turn = ++cropping;
    const image = await loadImage(p.src);
    if (turn !== cropping || current?.photo !== p) return;
    p.out = crop(image, p);
    $('photo-now').src = p.out;
    save();
    drawPaper();
  }

  const designStep = () => {
    const filled = new Set(Resume.build(current).sections.map((s) => s.id));
    const order = current.order;
    const own = Resume.FONTS[Resume.STYLES[current.style].font].label;
    return `${designs()}${photoBox()}${choice(
      'color',
      'Color',
      Object.entries(Resume.COLORS).map(([k, [t, c]]) => [k, t, c]),
      'swatches',
    )}${choice('font', 'Typeface', [
      ['', `The design’s own (${own})`],
      ['public', 'Public Sans: plain and modern'],
      ['serif', 'Source Serif: traditional'],
      ['clear', 'Atkinson Hyperlegible: made for readers with low vision'],
    ])}<p class="help">Word files use Calibri, Georgia or Arial instead, because those come with Word.</p>${choice(
      'size',
      'Text size',
      [
        [10, '10 point: fits more, harder to read'],
        [11, '11 point: recommended'],
        [12, '12 point: easiest to read'],
      ],
    )}${choice(
      'paper',
      'Paper',
      Object.entries(Resume.PAPERS).map(([k, [t]]) => [k, t]),
    )}${
      mode === 'letter'
        ? '<p class="tip">Your resume uses the same design, so the two match.</p>'
        : `
<h3 id="h-order">Section order</h3><p class="help">Put what matters most for this job near the top.<span id="order-help"${Resume.STYLES[current.style].col ? '' : ' hidden'}> In this design, skills, licenses and languages go in the side column. Word files have one column.</span></p><ol class="order" aria-labelledby="h-order">${order
            .map(
              (s, i) =>
                `<li><span>${SECTIONS[s]}${filled.has(s) ? '' : ' <span class="mut">(empty)</span>'}</span><div class="tools">${tool('up', `order.${i}`, `Move ${SECTIONS[s]} up`, i === 0)}${tool('down', `order.${i}`, `Move ${SECTIONS[s]} down`, i === order.length - 1)}</div></li>`,
            )
            .join('')}</ol>`
    }`;
  };

  /* ---------- cover letter steps ---------- */
  const employerStep = () =>
    `<p class="mut">The letter uses your resume’s contact details, design and job posting.</p>
<div class="grid">${input('letter.job', 'Job title', { help: 'As written in the posting' })}${input('letter.org', 'Organization')}${input('letter.person', 'Hiring manager’s name', { help: 'Optional. Worth a quick search' })}${input('letter.about', 'Their job title', { help: 'Optional' })}</div>
${area('letter.address', 'Address', { help: 'Optional. One line for each part.', rows: 2 })}
${input('letter.date', 'Date', { help: `Leave empty to use the day you download it, such as ${Resume.today()}.` })}
<h3>Your details</h3><p class="help">Changing these also changes your resume.</p>${details()}`;
  // A list of templates. Each adds its text to a field, with the job and organization filled in.
  const templates = (key, title) =>
    `<h3>${title}</h3><ul class="phrases">${LETTERS[key]
      .map(([label, text], i) => {
        const t = Resume.fillIn(text, current.letter);
        return `<li><div><b>${esc(label)}</b><br>${marked(t)}</div>${adder(key, t, label, i)}</li>`;
      })
      .join('')}</ul>`;
  const adder = (key, t, label, i) =>
    `<button type="button" data-act="insert" data-p="${key}" data-t="${esc(t)}" id="insert-${key}-${i}">Use<span class="vh"> ${esc(label)}</span></button>`;
  const openingStep = () =>
    `${area('letter.open', 'Opening', { help: 'Name the job, then give your strongest reason in two or three sentences.', rows: 6 })}${templates('open', 'Ways to start')}`;
  function proofStep() {
    const points = ENTRIES.flatMap((k) =>
      current[k].flatMap((e) =>
        e.bullets.filter((b) => b.trim() && !/\[[^\]]*\]/.test(b)).map((b) => [Resume.sentence(e, b), b]),
      ),
    );
    const { have } = Resume.match(current);
    return `${area('letter.proof', 'Your evidence', { help: 'One or two examples that fit this job. Say how you did it and what changed.', rows: 9 })}${
      have.length
        ? `<div class="tip"><h3>The posting asks for these, and your resume shows them</h3><p>${have.map(esc).join(', ')}.</p></div>`
        : current.posting.trim()
          ? ''
          : `<p class="mut"><a href="./#build/${current.id}/7/posting">Paste the job posting</a> to see which of your strengths it asks for.</p>`
    }<h3>From your resume</h3>${
      points.length
        ? `<p class="mut">Choose one or two, then add what the resume leaves out.</p><ul class="phrases">${points
            .map(([t], i) => `<li><span>${esc(t)}</span>${adder('proof', t, t, i)}</li>`)
            .join('')}</ul>`
        : `<p class="mut">Finished points from <a href="./#build/${current.id}/3">your experience</a> appear here, ready to use.</p>`
    }`;
  }
  const fitStep = () => {
    const role = ROLE[current.role];
    const line = role ? LETTERS.role[role.id] : '';
    return `${area('letter.fit', 'Why this organization', { help: 'Two or three sentences that you couldn’t send to anyone else.', rows: 5 })}${templates('fit', 'Ways to say it')}${
      line
        ? `<h3>About the work itself</h3><ul class="phrases"><li><span>${esc(line)}</span>${adder('fit', line, 'this sentence', 'role')}</li></ul>`
        : ''
    }${area('letter.close', 'Closing', { rows: 4 })}${templates('close', 'Ways to close')}${pick(
      'letter.sign',
      'Sign off',
      Resume.SIGN.map((v) => [v, v]),
    )}`;
  };
  const letterReview = () =>
    `<div id="checks">${checksHtml()}</div>
<h3>Download</h3><p class="mut">Send it in the same format as your resume. For an email, copy the text into the message instead.</p>
${downloads()}
<h3>Applying for something else?</h3><p class="mut">Make a copy of this resume and letter, then change the employer and the reasons.</p>
<div class="row"><button type="button" id="d-dup">Make a copy</button></div>`;

  const downloads = () =>
    `<div class="row"><button type="button" class="go" id="d-pdf">Download PDF</button><button type="button" id="d-word">Download for Word</button><button type="button" id="d-text">Download plain text</button><button type="button" id="d-copy">Copy text</button></div>
<p id="d-note" class="mut" role="status"></p>`;

  function reviewStep() {
    return `<div id="checks">${checksHtml()}</div>
<h3>Download</h3><p class="mut">Use the PDF unless the employer asks for Word. Use plain text for online forms.</p>
${downloads()}
<h3>Add a cover letter</h3><p class="mut">It matches this design and can use points from this resume.</p>
<div class="row"><a class="btn" href="./#letter/${current.id}/1">${Resume.hasLetter(current) ? 'Open' : 'Write'} the cover letter</a></div>
<h3>Applying for something else?</h3><p class="mut">Make a copy and adjust it, so each application gets its own resume.</p>
<div class="row"><button type="button" id="d-dup">Make a copy</button></div>`;
  }
  function checksHtml() {
    const list = (mode === 'letter' ? Resume.checkLetter : Resume.check)(current, measured ?? {});
    const part = (level) =>
      list
        .filter((c) => c.level === level)
        .map((c) => `<li>${c.f ? `<a href="${linkTo(c.f)}">${esc(c.text)}</a>` : esc(c.text)}</li>`)
        .join('');
    const fixes = part('fix');
    const better = part('better');
    return `${fixes ? `<h3>Fix before you send it</h3><ul class="todo">${fixes}</ul>` : '<p class="ok">Nothing needs fixing.</p>'}${better ? `<h3>Make it stronger</h3><ul class="todo">${better}</ul>` : ''}<p class="mut">These checks can’t tell whether something is true or spelled right. Read it aloud once, and leave out anything that could identify a client.</p>`;
  }

  /* ---------- drawing the builder ---------- */
  function drawBuild(focusPath) {
    const r = current;
    $('h-build').textContent = r.name;
    const all = steps();
    $('docs').innerHTML = [
      ['build', 'Resume'],
      ['letter', 'Cover letter'],
    ]
      .map(
        ([m, label]) =>
          `<li><a href="./#${m}/${r.id}/1"${m === mode ? ' aria-current="true"' : ''}>${label}</a></li>`,
      )
      .join('');
    $('steps').innerHTML = all
      .map(
        ([n], i) =>
          `<li><a href="./#${mode}/${r.id}/${i + 1}"${i + 1 === step ? ' aria-current="step"' : ''}>${n}</a></li>`,
      )
      .join('');
    const go = (n, label, cls = '') => `<a class="btn ${cls}" href="./#${mode}/${r.id}/${n}">${label}</a>`;
    $('form').innerHTML =
      `<h2 id="h-step" tabindex="-1">${all[step - 1][0]}</h2>${all[step - 1][1]()}<div class="row pager">${step > 1 ? go(step - 1, 'Back') : ''}${step < all.length ? go(step + 1, `Next: ${all[step][0].toLowerCase()}`, 'go') : ''}</div><p class="err" id="unsaved" role="alert">${stored ? '' : UNSAVED}</p>`;
    if (mode === 'build' && step === 7) drawMatch();
    if (step === all.length) bindReview();
    drawPaper();
    if (focusPath) focusOn(fid(focusPath));
  }
  const UNSAVED = 'Your browser isn’t saving your work. Download a copy before you leave this page.';
  function focusOn(id) {
    const box = $(id);
    const el = box?.matches('fieldset') ? box.querySelector('input:checked, input') : box;
    el?.focus();
    el?.scrollIntoView({ block: 'center' });
  }
  const redraw = (id) => {
    drawBuild();
    if (id) focusOn(id);
  };

  let measured = null; // pages and missing characters in the PDF
  let timer;
  function drawPaper() {
    const doc = docNow();
    const box = $('paper');
    box.setAttribute('aria-label', mode === 'letter' ? 'Your cover letter' : 'Your resume');
    const top = box.scrollTop;
    const { cls, css } = Resume.paper(doc.look);
    box.className = cls;
    box.style.cssText = css;
    $('form').style.cssText = `--tint:${doc.look.color};--pale:${doc.look.pale}`; // colors the sketches
    box.style.fontSize = `${doc.look.size + 4}px`;
    box.innerHTML = Resume.toHtml(doc, { blank: linkTo });
    box.scrollTop = top;
    clearTimeout(timer);
    timer = setTimeout(measure, 200);
  }
  async function measure() {
    const r = current;
    try {
      const files = await loadFonts(docNow().look.font);
      if (r !== current || view !== 'build') return;
      const doc = docNow();
      if (Resume.FONTS[doc.look.font].file !== files.name) return; // a newer choice is on its way
      measured = Pdf.measure(doc, files);
      $('pages').innerHTML =
        `<span>${measured.pages} ${measured.pages === 1 ? 'page' : 'pages'} as a PDF</span><span>${Resume.STYLES[r.style].label}</span>`;
      if ($('checks')) {
        const html = checksHtml();
        // Redraw only when something changed, so keyboard focus stays put.
        if ($('checks').dataset.html !== html) {
          $('checks').innerHTML = html;
          $('checks').dataset.html = html;
        }
      }
    } catch {
      $('pages').textContent = 'Preview';
    }
  }

  /* ---------- typing and choosing ---------- */
  const form = $('form');
  form.onsubmit = (e) => e.preventDefault();
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.type === 'file') {
      const file = t.files[0];
      t.value = '';
      if (file) addPhoto(file);
      return;
    }
    if (t.dataset.crop) {
      current.photo[t.dataset.crop] = Number(t.value);
      adjustPhoto();
      return;
    }
    const path = t.dataset.f;
    if (t.dataset.d) {
      const p = t.dataset.d;
      const y = $(`${fid(p)}-y`).value.trim();
      const m = $(fid(p)).value;
      set(p, /^\d{4}$/.test(y) ? (m ? `${y}-${m}` : y) : '');
    } else if (!path) return;
    else if (t.type === 'checkbox') {
      set(path, t.checked);
      save();
      return redraw(t.id);
    } else if ('point' in t.dataset && t.value.includes('\n')) return splitPoint(path, t);
    else set(path, path === 'size' ? Number(t.value) : t.value);
    save();
    if (path === 'setting') return redraw(t.id);
    if (path === 'name') $('h-build').textContent = t.value || 'My resume';
    if (path === 'posting') drawMatch();
    if (path === 'style' && $('order-help')) $('order-help').hidden = !Resume.STYLES[t.value].col;
    if (path === 'style')
      form.querySelector('#f-font .opt > span').textContent =
        `The design’s own (${Resume.FONTS[Resume.STYLES[t.value].font].label})`;
    const entry = t.closest('.entry');
    if (entry) {
      const [kind, i] = entry.dataset.entry.split('.');
      entry.querySelector('summary').textContent = entryName(current[kind][i]) || `New ${WHAT[kind]}`;
    }
    $('unsaved').textContent = stored ? '' : UNSAVED;
    drawPaper();
  });
  // A new line in a point, typed or pasted, starts the next point.
  function splitPoint(path, t) {
    const keys = path.split('.');
    const j = Number(keys.pop());
    const list = get(keys.join('.'));
    const at = t.value.slice(0, t.selectionStart).split('\n').length - 1;
    const parts = t.value.split('\n').map((s) => s.replace(/^\s*[•●▪◦*–-]\s+/, '').trim());
    const keep = parts.filter((s, i) => s || i === at);
    list.splice(j, 1, ...keep);
    save();
    const now = j + keep.indexOf(parts[at], Math.max(0, parts.slice(0, at).filter(Boolean).length));
    redraw(fid(`${keys.join('.')}.${now}`));
    $(fid(`${keys.join('.')}.${now}`))?.setSelectionRange(0, 0);
  }
  form.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key === 'Backspace' && 'point' in t.dataset && !t.value) {
      const keys = t.dataset.f.split('.');
      const j = Number(keys.pop());
      const list = get(keys.join('.'));
      if (list.length < 2) return;
      e.preventDefault();
      list.splice(j, 1);
      save();
      redraw(fid(`${keys.join('.')}.${Math.max(0, j - 1)}`));
    }
  });
  form.addEventListener(
    'toggle',
    (e) => {
      const p = e.target.dataset?.entry;
      if (p) e.target.open ? opened.add(p) : opened.delete(p);
    },
    true,
  );

  const reopen = (kind, map) => {
    opened = new Set(
      [...opened].flatMap((p) => {
        const [k, i] = p.split('.');
        if (k !== kind) return [p];
        const to = map(Number(i));
        return to === null ? [] : [`${k}.${to}`];
      }),
    );
  };
  form.addEventListener('click', (e) => {
    if (e.target.id === 'photo-off') {
      current.photo = null;
      save();
      redraw('f-photo');
      say('Photo removed');
      return;
    }
    const t = e.target.closest('button[data-act]');
    if (!t) return;
    const { act, p } = t.dataset;
    const keys = p.split('.');
    if (act === 'add') {
      const entry = ENTRIES.includes(p);
      current[p].push(entry ? Resume.newEntry() : Resume.newRow(p));
      const i = current[p].length - 1;
      if (entry) opened.add(`${p}.${i}`);
      save();
      redraw(fid(`${p}.${i}.${entry ? 'title' : { edu: 'degree', certs: 'name', skills: 'k' }[p]}`));
    } else if (act === 'point') {
      const list = get(`${p}.bullets`);
      if (list.at(-1)?.trim() || !list.length) list.push('');
      save();
      redraw(fid(`${p}.bullets.${list.length - 1}`));
    } else if (act === 'up' || act === 'down') {
      const i = Number(keys.pop());
      const base = keys.join('.');
      const list = get(base);
      const j = i + (act === 'up' ? -1 : 1);
      [list[i], list[j]] = [list[j], list[i]];
      if (ENTRIES.includes(base)) reopen(base, (n) => (n === i ? j : n === j ? i : n));
      save();
      const id = (a) => `${a}-${[...keys, j].join('-')}`;
      drawBuild();
      // At the end of the list this button is off, so focus moves to its partner.
      const next = $(id(act)).disabled ? id(act === 'up' ? 'down' : 'up') : id(act);
      focusOn(next);
      say(`Moved to position ${j + 1} of ${list.length}`);
    } else if (act === 'drop') {
      const j = Number(keys.pop());
      const base = keys.join('.');
      const list = get(base);
      list.splice(j, 1);
      if (!list.length) list.push('');
      save();
      redraw(fid(`${base}.${Math.min(j, list.length - 1)}`));
      say('Point removed');
    } else if (act === 'remove') {
      const i = Number(keys[1]);
      const kind = keys[0];
      const item = current[kind][i];
      const empty = ENTRIES.includes(kind)
        ? Resume.entryEmpty(item)
        : !Object.values(item).some((v) => String(v).trim());
      const then = () => {
        current[kind].splice(i, 1);
        if (ENTRIES.includes(kind)) reopen(kind, (n) => (n === i ? null : n > i ? n - 1 : n));
        save();
        redraw(`add-${kind}`);
        say('Removed');
      };
      if (empty) then();
      else ask('Remove this entry?', 'This removes everything you wrote in it.', 'Remove', then);
    } else if (act === 'cred') {
      const c = CREDS[p];
      current.certs.push({ ...Resume.newRow('certs'), name: `${c[1]} (${c[0]})`, org: c[2] });
      if (p === 'nims')
        Object.assign(current.certs.at(-1), { name: '[ICS-100, ICS-200 and IS-700]', org: 'FEMA' });
      if (p === 'rn')
        Object.assign(current.certs.at(-1), {
          name: 'Registered Nurse (RN)',
          org: '[State] Board of Nursing',
        });
      save();
      redraw(fid(`certs.${current.certs.length - 1}.name`));
    } else if (act === 'starter') {
      const role = ROLE[current.role];
      if (p === 'summary') current.summary = role.summary;
      else current.skills = role.skills.map(([k, v]) => ({ k, v }));
      save();
      redraw(p === 'summary' ? fid('summary') : fid('skills.0.v'));
      say('Template added. Replace the words in brackets.');
    } else if (act === 'insert') {
      const old = current.letter[p].trimEnd();
      current.letter[p] = old ? `${old}${p === 'proof' ? ' ' : '\n\n'}${t.dataset.t}` : t.dataset.t;
      save();
      redraw(fid(`letter.${p}`));
      say('Added. Make it your own.');
    } else if (act === 'phrases') openPhrases(p);
  });

  /* ---------- phrases ---------- */
  const roleOptions = `<option value="">All jobs</option>${ROLES.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}`;
  $('ph-r').innerHTML = $('pb-r').innerHTML = roleOptions;
  // The same list is used on its own page and in the builder's dialog.
  function drawPhrases(box, label, level) {
    const words = $(`${box}-q`).value.toLowerCase().split(/\s+/).filter(Boolean);
    const role = $(`${box}-r`).value;
    let n = 0;
    $(`${box}-list`).innerHTML = PHRASES.map(([topic, list]) => {
      const hits = list.filter(
        ([t, roles]) =>
          (!role || roles.split(' ').includes(role)) &&
          words.every((w) => `${topic} ${t}`.toLowerCase().includes(w)),
      );
      n += hits.length;
      return hits.length
        ? `<h${level}>${esc(topic)}</h${level}><ul class="phrases">${hits.map(([t]) => `<li><span>${marked(t)}</span><button type="button" data-t="${esc(t)}">${label}<span class="vh">: ${esc(t)}</span></button></li>`).join('')}</ul>`
        : '';
    }).join('');
    $(`${box}-n`).textContent = n
      ? `${n} ${n === 1 ? 'phrase' : 'phrases'}`
      : 'No phrase matches. Try a broader word.';
  }
  const drawPhrasePage = () => drawPhrases('ph', 'Copy', 2);
  const drawPhraseBox = () => drawPhrases('pb', 'Add', 3);
  $('ph-q').oninput = $('ph-r').onchange = drawPhrasePage;
  $('pb-q').oninput = $('pb-r').onchange = drawPhraseBox;
  $('ph-list').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.t);
      b.firstChild.textContent = 'Copied';
      say('Copied');
    } catch {
      b.firstChild.textContent = 'Blocked';
      say('Your browser blocked copying');
    }
  };
  let target = null;
  function openPhrases(path) {
    target = path;
    $('pb-q').value = '';
    $('pb-r').value = current.role;
    drawPhraseBox();
    $('phrase-box').showModal();
    $('pb-q').focus();
  }
  $('pb-list').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const list = get(`${target}.bullets`);
    const free = list.findIndex((t) => !t.trim());
    if (free >= 0) list[free] = b.dataset.t;
    else list.push(b.dataset.t);
    save();
    drawPaper();
    b.firstChild.textContent = 'Added';
    say('Added to your resume');
  };
  $('pb-x').onclick = () => $('phrase-box').close();
  $('phrase-box').onclose = () => {
    if (view === 'build') redraw(`phrases-${target.replaceAll('.', '-')}`);
  };

  /* ---------- downloads ---------- */
  const fileName = (ext) =>
    `${[Resume.tidy(current.basics.name), mode === 'letter' ? 'Cover letter' : 'Resume']
      .filter(Boolean)
      .join(' ')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')}.${ext}`;
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const fonts = {};
  const loadFonts = (id) => {
    const { file, serif } = Resume.FONTS[id];
    const get = (w) =>
      fetch(`assets/fonts/${file}-${w}.ttf`).then((r) => {
        if (!r.ok) throw new Error('font');
        return r.arrayBuffer();
      });
    return (fonts[id] ??= Promise.all([get(400), get(700)])
      .then(([regular, bold]) => ({ name: file, serif, regular, bold }))
      .catch((error) => {
        delete fonts[id];
        throw error;
      }));
  };
  const makePdf = async () => {
    const doc = docNow();
    return Pdf.make(doc, await loadFonts(doc.look.font));
  };
  function bindReview() {
    const note = (t) => ($('d-note').textContent = t);
    $('d-pdf').onclick = async () => {
      note('Making the PDF…');
      try {
        const { blob, missing } = await makePdf();
        if (missing.length)
          return note(
            `This typeface doesn’t have these characters: ${missing.join(' ')}. Try Public Sans in the Design step, or download the Word file, which keeps them.`,
          );
        download(blob, fileName('pdf'));
        note('PDF downloaded. It is tagged for screen readers.');
      } catch {
        note('The PDF could not be made. Check your connection and try again, or download the Word file.');
      }
    };
    $('d-word').onclick = () => {
      download(Docx.make(docNow()), fileName('docx'));
      note('Word file downloaded. You can edit everything in it.');
    };
    $('d-text').onclick = () => {
      download(new Blob([Resume.toText(docNow())], { type: 'text/plain;charset=utf-8' }), fileName('txt'));
      note('Plain text downloaded.');
    };
    $('d-copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(Resume.toText(docNow()));
        note('Text copied.');
      } catch {
        note('Your browser blocked copying. Download the plain text instead.');
      }
    };
    $('d-dup').onclick = () => duplicate(current);
  }

  /* ---------- home and saved resumes ---------- */
  function create(raw, name, to = 'build') {
    const r = Resume.clean({ ...raw, id: Resume.uid(), name, t: Date.now() });
    S.resumes.unshift(r);
    opened = new Set(r.work.length ? ['work.0'] : []);
    current = null;
    save();
    location.hash = `#${to}/${r.id}/1`;
  }
  const duplicate = (r) => {
    create(JSON.parse(JSON.stringify(r)), `${r.name} (copy)`.slice(0, 120), mode);
    say('Copy made. You are now editing the copy.');
  };
  const byDate = () => [...S.resumes].sort((a, b) => b.t - a.t);
  const when = (r) => new Date(r.t).toLocaleDateString('en-US', { dateStyle: 'medium' });
  const resumeRow = (r) =>
    `<li><a href="./#build/${r.id}/${r.basics.name ? 9 : 1}"><b>${esc(r.name)}</b><small>Last changed ${when(r)}</small></a></li>`;
  function drawHome() {
    const ex = Resume.build(Resume.clean({ ...EXAMPLES.nurse, style: 'accent' }));
    const { cls, css } = Resume.paper(ex.look);
    $('peek').className = cls;
    $('peek').style.cssText = css;
    $('peek').innerHTML = Resume.toHtml(ex, { level: 2 });
    $('start').innerHTML =
      `${S.resumes.length ? `<h2>Keep going</h2><ul class="rows">${byDate().slice(0, 3).map(resumeRow).join('')}</ul>` : ''}<h2>What job do you want?</h2><p class="mut">Your choice sets the suggestions. You can use any section and any phrase.</p><ul class="rows">${ROLES.map((r) => `<li><button type="button" data-role="${r.id}"><b>${esc(r.name)}</b><small>${esc(r.sum)}</small></button></li>`).join('')}</ul><h2>Only need a cover letter?</h2><p class="mut">Start with the letter. You can add the resume later, in the same design.</p><div class="row"><button type="button" data-letter>Write a cover letter</button></div><h2>See a finished one first</h2><p class="mut">Each example has a resume and a cover letter. Open one and change anything. The people in them are invented.</p><div class="row">${Object.entries(
        EXAMPLES,
      )
        .map(([k, e]) => `<button type="button" data-example="${k}">${esc(e.label)} example</button>`)
        .join('')}</div>`;
  }
  $('start').onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.example) {
      const ex = EXAMPLES[b.dataset.example];
      create(ex, ex.name);
    } else if (b && 'letter' in b.dataset) create({}, 'My application', 'letter');
    else if (b?.dataset.role) {
      const r = ROLE[b.dataset.role];
      create({ role: r.id, work: [Resume.newEntry()] }, `${r.name} resume`);
    }
  };
  function drawSaved() {
    const list = byDate();
    $('saved').innerHTML = list.length
      ? `<ul class="order">${list.map((r) => `<li><div><a href="./#build/${r.id}/1"><b>${esc(r.name)}</b></a><br><span class="mut">Last changed ${when(r)}</span></div><div class="row"><a class="btn" href="./#letter/${r.id}/1">${Resume.hasLetter(r) ? 'Cover letter' : 'Add a cover letter'}<span class="vh"> for ${esc(r.name)}</span></a><button type="button" data-dup="${r.id}">Copy<span class="vh"> ${esc(r.name)}</span></button><button type="button" data-del="${r.id}">Delete<span class="vh"> ${esc(r.name)}</span></button></div></li>`).join('')}</ul>`
      : '<p>You haven’t started a resume yet. <a href="./#home">Choose a job to begin</a>.</p>';
    $('backup').disabled = $('clear').disabled = !list.length;
  }
  $('saved').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const r = S.resumes.find((x) => x.id === (b.dataset.dup ?? b.dataset.del));
    if (b.dataset.dup) return duplicate(r);
    ask(`Delete “${r.name}”?`, 'You can’t undo this.', 'Delete', () => {
      S.resumes = S.resumes.filter((x) => x !== r);
      save();
      drawSaved();
      $('h-saved').focus();
      say('Resume deleted');
    });
  };
  const backupNote = (t) => ($('backup-note').textContent = t);
  $('backup').onclick = () => {
    download(
      new Blob([JSON.stringify({ app: KEY, ...S }, null, 1)], { type: 'application/json' }),
      'resume-studio-backup.json',
    );
    backupNote(
      'Backup downloaded. It contains your contact details and photos, so keep it somewhere private.',
    );
  };
  $('restore').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (raw.app !== KEY || !Array.isArray(raw.resumes)) throw new Error('format');
      let n = 0;
      for (const r of raw.resumes.map((x) => Resume.clean(x))) {
        const same = S.resumes.find((x) => x.id === r.id);
        if (same && JSON.stringify(same) === JSON.stringify(r)) continue;
        // Never replace newer work: a different version comes in beside it.
        S.resumes.push(same ? { ...r, id: Resume.uid(), name: `${r.name} (from backup)` } : r);
        n++;
      }
      save();
      drawSaved();
      backupNote(
        n ? `${n} ${n === 1 ? 'resume' : 'resumes'} added.` : 'Everything in that backup is already here.',
      );
    } catch {
      backupNote('That file isn’t a Resume Studio backup.');
    }
  };
  $('clear').onclick = () =>
    ask(
      'Delete everything?',
      'This removes every resume from this browser. You can’t undo it.',
      'Delete all',
      () => {
        S = { resumes: [] };
        current = null;
        save();
        drawSaved();
        $('h-saved').focus();
        say('Everything was deleted');
      },
    );

  /* ---------- confirmation dialog ---------- */
  let onYes = null;
  function ask(title, detail, yes, then) {
    $('ask-h').textContent = title;
    $('ask-p').textContent = detail;
    $('ask-yes').textContent = yes;
    onYes = then;
    $('ask').showModal();
  }
  $('ask-no').onclick = () => $('ask').close();
  $('ask-yes').onclick = () => {
    $('ask').close();
    onYes?.();
  };

  /* ---------- routes ---------- */
  function route(first) {
    const [to, id, n, path] = decodeURIComponent(location.hash.slice(1)).split('/');
    if (to === 'main') return;
    const r = ['build', 'letter'].includes(to) ? S.resumes.find((x) => x.id === id) : null;
    const next = r ? 'build' : ['saved', 'phrases'].includes(to) ? to : 'home';
    const moved = next !== view || r !== current || (r && to !== mode);
    if (r && to !== mode) measured = null;
    mode = r ? to : 'build';
    if (r !== current) {
      measured = null;
      if (current) opened = new Set(r?.work.length ? ['work.0'] : []);
      else if (!opened.size && r?.work.length) opened.add('work.0');
    }
    view = next;
    current = r ?? null;
    document.body.dataset.view = view;
    for (const v of ['home', 'build', 'saved', 'phrases']) $(`v-${v}`).hidden = v !== view;
    if (view !== 'build')
      $('form').innerHTML = $('paper').innerHTML = $('steps').innerHTML = $('docs').innerHTML = '';
    if (view !== 'home') $('peek').innerHTML = $('start').innerHTML = '';
    for (const a of document.querySelectorAll('header nav a[href^="./#"]'))
      if (a.hash === `#${view === 'build' ? 'home' : view}`)
        a.setAttribute('aria-current', view === 'build' ? 'true' : 'page');
      else a.removeAttribute('aria-current');

    if (view === 'build') {
      step = Math.min(steps().length, Math.max(1, Number(n) || 1));
      const real = path && get(path.replace(/\.bullets\.\d+$/, '.bullets')) !== undefined;
      if (path) opened.add(path.split('.').slice(0, 2).join('.'));
      drawBuild();
      document.title = `${steps()[step - 1][0]}, ${mode === 'letter' ? 'cover letter, ' : ''}${r.name} | Public Health Resume Studio`;
      if (path && (real || path === 'work' || path === 'skills')) {
        focusOn($(fid(path)) ? fid(path) : `add-${path}`);
        // Leave the address without the field, so choosing the same link again still works.
        history.replaceState(null, '', `#${mode}/${r.id}/${step}`);
        return;
      }
    } else {
      document.title =
        { saved: 'My resumes', phrases: 'Phrase bank' }[view] !== undefined
          ? `${{ saved: 'My resumes', phrases: 'Phrase bank' }[view]} | Public Health Resume Studio`
          : TITLE;
      if (view === 'home') drawHome();
      else if (view === 'saved') {
        backupNote('');
        drawSaved();
      } else drawPhrasePage();
    }
    if (first) return;
    scrollTo(0, 0);
    $(view === 'build' ? (moved ? 'h-build' : 'h-step') : `h-${view}`).focus({ preventScroll: true });
    if (view === 'build' && !moved) $('h-step').scrollIntoView({ block: 'nearest' });
  }
  addEventListener('hashchange', () => route(false));
  // Another tab changed the saved resumes: use its version, so neither tab overwrites the other.
  addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    read();
    route(true);
  });
  $('skip').onclick = (e) => {
    e.preventDefault();
    $('main').focus();
    $('main').scrollIntoView();
  };
  route(true);
}
