// Browser tests: main features, keyboard use, downloads, page errors, sideways scrolling and axe rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ROLES, Resume } from './content.mjs';
import { serve } from './serve.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];

async function open(options) {
  const page = await (await browser.newContext({ reducedMotion: 'reduce', ...options })).newPage();
  page.on('pageerror', (e) => problems.push(`Script error: ${e.message}`));
  page.on('request', (r) => {
    if (!r.url().startsWith(url) && !/^(blob|data):/.test(r.url()))
      problems.push(`Outside request: ${r.url()}`);
  });
  return page;
}
async function audit(page, label) {
  if (!(await page.evaluate('!!window.axe'))) await page.evaluate(axe);
  const found = await page.evaluate(
    `axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes[0].html.slice(0, 160)))`,
  );
  problems.push(...found.map((f) => `${label}: ${f}`));
  if (await page.evaluate('document.documentElement.scrollWidth > innerWidth'))
    problems.push(`${label}: scrolls sideways`);
  const twice = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  if (twice.length) problems.push(`${label}: repeated ids ${twice}`);
}
const save = async (page, button) => {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
};
const step = (page, n) => page.click(`#steps li:nth-child(${n}) a`);
const focused = (page) => page.evaluate('document.activeElement.id');
const until = (page, id) => page.waitForFunction((x) => document.activeElement.id === x, id);

try {
  /* ---------- a new resume ---------- */
  const page = await open({ viewport: { width: 1300, height: 900 } });
  await page.goto(url);
  await page.focus('#connect-close');
  await page.keyboard.press('Enter');
  assert.ok(await page.isHidden('#connect'), 'the invitation closes from the keyboard');
  await page.click('[data-role=epi]');
  await until(page, 'h-build');
  await page.fill('#f-basics-name', 'Ana <b>Peña</b>');
  await page.fill('#f-basics-email', 'ana@county.gov');
  assert.match(await page.innerText('#paper'), /Ana <b>Peña<\/b>/, 'the preview shows typing as plain text');

  // points: Enter, paste, Backspace, move
  await step(page, 3);
  await until(page, 'h-step');
  await page.fill('#f-work-0-title', 'Epidemiologist');
  await page.fill('#f-work-0-org', 'County Health');
  assert.equal(await page.innerText('#s-work-0'), 'Epidemiologist, County Health');
  await page.selectOption('#f-work-0-start', '03');
  await page.fill('#f-work-0-start-y', '2022');
  await page.check('#f-work-0-now');
  assert.match(await page.innerText('#paper'), /March 2022 to present/);
  await page.fill('#f-work-0-bullets-0', 'First point');
  await page.press('#f-work-0-bullets-0', 'End');
  await page.keyboard.press('Enter');
  await until(page, 'f-work-0-bullets-1');
  await page.keyboard.type('Second point');
  await page.keyboard.press('Enter');
  await until(page, 'f-work-0-bullets-2');
  await page.keyboard.press('Backspace');
  await until(page, 'f-work-0-bullets-1');
  assert.equal(await page.locator('.points li').count(), 2, 'Backspace removes an empty point');
  await page.click('#up-work-0-bullets-1');
  assert.equal(await page.inputValue('#f-work-0-bullets-0'), 'Second point');
  assert.equal(await focused(page), 'down-work-0-bullets-0', 'focus stays on a working button');
  await page.fill('#f-work-0-bullets-1', '• One\n• Two\n\n- Three');
  const points = await page.locator('.points textarea').evaluateAll((l) => l.map((t) => t.value));
  assert.deepEqual(points.filter(Boolean), ['Second point', 'One', 'Two', 'Three'], 'a pasted list is split');

  // phrases
  await page.click('#phrases-work-0');
  assert.equal(await page.inputValue('#pb-r'), 'epi', 'the dialog starts with this job');
  await page.fill('#pb-q', 'dashboard');
  await page.click('#pb-list button');
  await page.keyboard.press('Escape');
  await until(page, 'phrases-work-0');
  assert.match(await page.innerText('#paper'), /Built a \[software\] dashboard/);

  // a blank in the preview leads to its field
  await page.click('#paper a.blank >> nth=0');
  await page.waitForFunction(() => /^f-work-0-bullets-/.test(document.activeElement.id));

  // move and remove jobs
  await page.click('#add-work');
  await until(page, 'f-work-1-title');
  await page.keyboard.type('Analyst');
  await page.click('#up-work-1');
  assert.equal(await page.inputValue('#f-work-0-title'), 'Analyst');
  await page.click('[data-act=remove][data-p="work.0"]');
  await page.click('#ask-yes');
  assert.equal(await page.locator('.entry').count(), 1);

  // federal fields and checks
  await step(page, 1);
  await page.selectOption('#f-setting', 'federal');
  await step(page, 9);
  await page.click('#checks a:has-text("hours per week")');
  await until(page, 'f-work-0-hours');
  await page.keyboard.type('40');
  assert.match(await page.innerText('#paper'), /40 hours per week/);

  // suggestions
  await step(page, 2);
  await page.click('#starter-summary');
  assert.match(await page.inputValue('#f-summary'), /^Epidemiologist with \[number\]/);
  await step(page, 4);
  await page.click('#cred-cph');
  assert.equal(await page.inputValue('#f-certs-0-name'), 'Certified in Public Health (CPH)');
  await step(page, 7);
  await page.fill('#f-posting', 'CPH preferred. Must know SQL.');
  assert.match(await page.innerText('#match'), /mentions 1 of the 2 terms/);

  // design and section order
  await step(page, 8);
  await page.check('#f-style input[value=compact]');
  assert.ok(await page.locator('#paper.sc-under').count());
  await page.check('#f-style input[value=statement]');
  assert.ok(await page.locator('#paper.hd-band.t-serif').count(), 'a design brings its typeface');
  await page.check('#f-font input[value=clear]');
  assert.ok(await page.locator('#paper.hd-band.t-clear').count(), 'a chosen typeface wins');
  await page.keyboard.press('ArrowUp');
  assert.ok(await page.locator('#paper.t-serif').count(), 'arrow keys move between choices');

  // photo: add, adjust, check, remove
  const face = {
    name: 'me.jpg',
    mimeType: 'image/jpeg',
    buffer: readFileSync(new URL('sample-photo.jpg', import.meta.url)),
  };
  await page.setInputFiles('#f-photo', { ...face, name: 'x.jpg', buffer: Buffer.from('not a picture') });
  await page.waitForFunction(() =>
    /could not be opened/.test(document.querySelector('#photo-note')?.textContent),
  );
  await page.setInputFiles('#f-photo', face);
  await until(page, 'photo-zoom');
  const before = await page.getAttribute('#paper .r-pic', 'src');
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await page.waitForFunction((old) => document.querySelector('#paper .r-pic').src !== old, before);
  assert.match(await page.getAttribute('#paper .r-pic', 'alt'), /^Photo of Ana/);
  await page.check('#f-style input[value=sidebar]');
  assert.ok(await page.isVisible('#order-help'));
  await step(page, 9);
  await page.waitForFunction(() => /leave photos out/.test(document.querySelector('#checks')?.textContent));
  const withPhoto = await save(page, '#d-pdf');
  assert.match(withPhoto.bytes.toString('latin1'), /\/S \/Figure.*\/Alt </, 'the photo has a description');
  assert.match((await save(page, '#d-word')).bytes.toString('latin1'), /word\/media\/photo\.jpg/);
  await step(page, 8);
  await page.click('#photo-off');
  await until(page, 'f-photo');
  assert.equal(await page.locator('#paper .r-pic').count(), 0);
  await page.check('#f-style input[value=compact]');
  await page.click('#down-order-0');
  assert.equal(await page.locator('#paper .r-h').first().innerText(), 'Experience');

  // downloads
  await step(page, 9);
  await page.waitForFunction(() => /page/.test(document.querySelector('#pages').textContent));
  const pdf = await save(page, '#d-pdf');
  assert.equal(pdf.name, 'Ana-b-Peña-b-Resume.pdf');
  assert.equal(pdf.bytes.subarray(0, 8).toString(), '%PDF-1.7');
  assert.match(pdf.bytes.toString('latin1'), /\/MarkInfo <<\/Marked true>>/);
  const word = await save(page, '#d-word');
  assert.equal(word.bytes.subarray(0, 2).toString(), 'PK');
  assert.match(word.bytes.toString(), /Ana &lt;b&gt;Peña/);
  const text = await save(page, '#d-text');
  assert.match(text.bytes.toString(), /^Ana <b>Peña<\/b>\n/);

  // cover letter: shares the resume's details, uses its points and has its own checks and files
  await page.click('#docs a:has-text("Cover letter")');
  await until(page, 'h-build');
  assert.equal(
    await page.getAttribute('#docs [aria-current]', 'href'),
    await page.getAttribute('#steps a', 'href'),
  );
  assert.match(await page.innerText('#paper'), /Dear hiring team,/);
  await page.fill('#f-letter-job', 'Epidemiologist II');
  await page.fill('#f-letter-org', 'Oak <County> Health');
  await step(page, 2);
  await page.click('#insert-open-0');
  await until(page, 'f-letter-open');
  assert.match(
    await page.inputValue('#f-letter-open'),
    /^I am applying for the Epidemiologist II position at Oak <County> Health\./,
  );
  await page.click('#paper a.blank >> nth=0');
  await until(page, 'f-letter-open');
  await step(page, 3);
  await page.click('#insert-proof-1');
  assert.match(await page.inputValue('#f-letter-proof'), /^At County Health, I \w+/);
  assert.match(await page.innerText('#form'), /your resume shows them/);
  await step(page, 6);
  await page.click('#checks a:has-text("Write a closing")');
  await until(page, 'f-letter-close');
  await page.click('#insert-close-0');
  await step(page, 6);
  await page.click('#checks a:has-text("Fill in [phone or email]")');
  await until(page, 'f-letter-close');
  await step(page, 6);
  const letter = await save(page, '#d-pdf');
  assert.equal(letter.name, 'Ana-b-Peña-b-Cover-letter.pdf');
  assert.match((await save(page, '#d-word')).bytes.toString(), /Application for Epidemiologist II/);
  assert.match((await save(page, '#d-text')).bytes.toString(), /Dear hiring team,\n\nI am applying/);
  await page.click('#docs a:has-text("Resume")');
  await until(page, 'h-build');
  assert.match(await page.innerText('#paper'), /Experience/);

  // letters the PDF font lacks stop the PDF, because a wrong name is worse than no file
  await step(page, 1);
  await page.fill('#f-basics-name', 'Ana 山田');
  await step(page, 9);
  await page.click('#d-pdf');
  await page.waitForFunction(() => /山 田/.test(document.querySelector('#d-note').textContent));

  // copies, reload, backup and restore
  await page.click('#d-dup');
  await until(page, 'h-build');
  await page.fill('#f-basics-name', 'Copy Only');
  await page.reload();
  assert.equal(await page.inputValue('#f-basics-name'), 'Copy Only', 'work survives a reload');
  await page.click('header a[href="./#saved"]');
  await until(page, 'h-saved');
  assert.equal(await page.locator('#saved li').count(), 2);
  const backup = await save(page, '#backup');
  await page.click('#clear');
  await page.keyboard.press('Escape');
  assert.equal(await focused(page), 'clear', 'focus returns after the dialog closes');
  assert.equal(await page.locator('#saved li').count(), 2, 'Escape cancels');
  const restore = (buffer) =>
    page.setInputFiles('#restore', { name: 'b.json', mimeType: 'application/json', buffer });
  const noted = (words) =>
    page.waitForFunction((w) => document.querySelector('#backup-note').textContent.includes(w), words);
  await restore(backup.bytes);
  await noted('already here');
  await page.click('#clear');
  await page.click('#ask-yes');
  assert.equal(await page.locator('#saved li').count(), 0);
  await restore(Buffer.from('{"a":1}'));
  await noted('isn’t a Resume Studio backup');
  await restore(backup.bytes);
  await noted('2 resumes added');

  // a letter without a resume
  await page.goto(`${url}#home`);
  await page.click('[data-letter]');
  await until(page, 'h-build');
  await page.fill('#f-basics-name', 'Only Letter');
  assert.match(await page.innerText('#paper'), /^Only Letter/);
  await page.goto(`${url}#saved`);
  await page.click('#saved li:first-child [data-del]');
  await page.click('#ask-yes');

  // two tabs share one set of resumes
  const second = await page.context().newPage();
  await second.goto(url);
  await second.click('[data-role=nurse]');
  await page.waitForFunction(() => document.querySelectorAll('#saved li').length === 3);
  await second.close();

  // without JavaScript, the page still points to the guides
  const bare = await open({ javaScriptEnabled: false });
  await bare.goto(url);
  assert.ok(await bare.isVisible('#no-js a'), 'the page explains itself without JavaScript');

  /* ---------- accessibility ---------- */
  const pages = [
    '',
    '#saved',
    '#phrases',
    '404.html',
    'guide/',
    'roles/',
    ...ROLES.map((r) => `roles/${r.slug}.html`),
  ];
  let views = 0;
  for (const [width, colorScheme] of [
    [1300, 'light'],
    [1300, 'dark'],
    [320, 'light'],
    [320, 'dark'],
  ]) {
    const view = await open({ viewport: { width, height: 800 }, colorScheme });
    const at = `at ${width}px, ${colorScheme}`;
    for (const path of pages) {
      await view.goto('about:blank');
      await view.goto(url + path);
      await audit(view, `${path || 'home'} ${at}`);
      views++;
    }
    // every step: an empty resume, a full one, and one with federal fields and open problems
    for (const start of ['[data-role=new]', '[data-example=nurse]', '[data-example=grad]']) {
      await view.goto('about:blank');
      await view.goto(url);
      await view.click(start);
      await until(view, 'h-build');
      if (start.includes('grad')) await view.selectOption('#f-setting', 'federal');
      for (let n = 1; n <= 9; n++) {
        await step(view, n);
        if (n === 7) await view.fill('#f-posting', 'Requires SQL, RN and immunization experience.');
        if (n === 8)
          await view.check(`#f-style input[value=${start.includes('new') ? 'modern' : 'compact'}]`);
        if (n === 8 && start.includes('nurse')) {
          await view.setInputFiles('#f-photo', fileURLToPath(new URL('sample-photo.jpg', import.meta.url)));
          await until(view, 'photo-zoom');
          for (const [i, style] of Object.keys(Resume.STYLES).entries()) {
            const colors = Object.keys(Resume.COLORS);
            await view.check(`#f-style input[value=${style}]`);
            await view.check(`#f-color input[value=${colors[i % colors.length]}]`);
            await audit(view, `${style} ${at}`);
            views++;
          }
        }
        await view.waitForTimeout(250);
        await audit(view, `${start} step ${n} ${at}`);
        views++;
      }
    }
    for (const start of ['[data-letter]', '[data-example=nurse]']) {
      await view.goto('about:blank');
      await view.goto(url);
      await view.click(start);
      await until(view, 'h-build');
      if (start.includes('nurse')) {
        await step(view, 7);
        await view.fill('#f-posting', 'Requires RN and immunization experience.');
        await view.click('#docs a:has-text("Cover letter")');
        await until(view, 'h-build');
      }
      for (let n = 1; n <= 6; n++) {
        await step(view, n);
        await view.waitForTimeout(250);
        await audit(view, `letter ${start} step ${n} ${at}`);
        views++;
      }
    }
    await view.click('#docs a:has-text("Resume")');
    await until(view, 'h-build');
    await step(view, 3);
    await view.click('#phrases-work-0');
    await audit(view, `phrases dialog ${at}`);
    await view.click('#pb-x');
    await view.goto(`${url}#saved`);
    await audit(view, `saved resumes ${at}`);
    await view.click('#clear');
    await audit(view, `delete dialog ${at}`);
    views += 3;
  }

  assert.deepEqual(
    [...new Set(problems)].filter((p) => !p.includes('Outside request: https://jdc724.github.io')),
    [],
  );
  console.log(`Features work and ${views} views have no automated accessibility violations.`);
} finally {
  await browser.close();
  server.close();
}
