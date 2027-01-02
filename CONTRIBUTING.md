# Contributing

Corrections from people who hire for or do this work are the most useful contribution. You don't need to write code: open an issue and describe the change.

Never include a real person's resume, client information or anything confidential.

## Edit the content

Job guides, phrases, credentials, posting terms and examples are in [`assets/js/data.js`](assets/js/data.js). The guide to accessible resumes is in [`scripts/guide.mjs`](scripts/guide.mjs).

**Phrases** look like this. The second part lists the jobs they suit.

```js
['Gave [number] vaccine doses a year at [clinics, schools or community sites]', 'nurse'],
```

- Start with a past-tense verb and leave off the period.
- Put every fact the writer must supply in [brackets]. Checks stay open until all brackets are gone.
- Don't write claims that most people couldn't honestly make.

**Letter templates** are in `LETTERS`. The app replaces `{job}` and `{org}` with the writer's own, and everything else they must supply goes in [brackets].

**Posting terms** start with the label people see, then other ways it is written. Abbreviations in capitals must match exactly, so "STI" won't match "sti". Everything else ignores case.

**Examples** must use invented people and organizations, `example.com` addresses and 555-01 phone numbers.

Keep role ids the same. Saved resumes depend on them.

## Build and test

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run build                     # refresh generated pages after editing content
npm run validate                  # content, checks and internal links
npm test                          # features and accessibility
```

Don't edit files in `roles/` or `guide/`, `sitemap.xml`, `404.html`, or the marked blocks in `index.html`. The build overwrites them. Update the date in `site.json` when you review the content.

## Designs

Designs, colors and typefaces are in `STYLES`, `COLORS` and `FONTS` in [`assets/js/resume.js`](assets/js/resume.js). A design combines a header (`head`), a section heading (`sec`) and sizes, so most new designs need one line. Add its id to `GROUPS` too. A new kind of header or heading also needs drawing in `pdf.js`, `docx.js` and `app.css`. Keep ids the same, because saved resumes use them. Colors need 7 to 1 contrast on white.

## PDF changes

```sh
npm run samples        # exports sample resumes to samples/
scripts/check-pdf.sh   # checks them against PDF/UA-1 with veraPDF (needs Java)
```

Then open the samples in [PAC](https://pac.pdf-accessibility.org/) on Windows. PAC has no command line, so this step is done by hand.

## Accessibility

Changes must meet WCAG 2.1 AA. The tests catch common failures, but please also try your change with only a keyboard, at 200% zoom, and with a screen reader if you can.

## Licensing

By contributing, you agree that code is shared under the [MIT License](LICENSE) and content under [CC BY 4.0](LICENSE-CONTENT).
