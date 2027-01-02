# Public Health Resume Studio

[![Checks](https://github.com/jdc724/public-health-resume-studio/actions/workflows/checks.yml/badge.svg)](https://github.com/jdc724/public-health-resume-studio/actions/workflows/checks.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-1d2b57)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-1d2b57)](LICENSE-CONTENT)

Build accessible, professional resumes and cover letters for public health jobs.

**[Open the resume studio](https://jdc724.github.io/public-health-resume-studio/)** · [Job guides](https://jdc724.github.io/public-health-resume-studio/roles/) · [Guide to accessible resumes](https://jdc724.github.io/public-health-resume-studio/guide/)

![The builder. A form for a nurse's current job is beside a live preview of the finished resume.](assets/img/screenshot-build.png)

## What it does

- **Starts from the job.** 11 job guides suggest what to show, a summary to adapt, skills and credentials.
- **Helps with the wording.** The phrase bank has 65 accomplishments, such as outbreak response, inspections and grants. Each has blanks for your own facts.
- **Writes the matching cover letter.** It shares the resume's contact details and design, turns resume points into sentences, and offers openings and closings to adapt. It warns you if the employer's name is missing, the usual sign of a reused letter.
- **Checks the resume.** It finds unfilled blanks, missing dates, expired licenses, weak openings and private details. For federal jobs, it also checks the two-page limit and hours per week.
- **Compares it with a job posting.** Paste a posting to see which of its public health terms your resume leaves out.
- **Makes files that everyone can read.** Download a tagged PDF, an editable Word file or plain text.
- **Looks the way you want.** Choose from 26 designs, 12 colors and three typefaces, and add a photo if you want one. Some designs have a side column, a timeline or a badge with your initials. All have strong contrast and a tagged reading order.
- **Keeps your details private.** There are no accounts or analytics, and nothing you type leaves the browser.

![Design choices, each with a small picture, beside a resume with a photo in a teal side column](assets/img/screenshot-designs.png)

![The cover letter step. Points from the resume, rewritten as sentences, are beside the finished letter.](assets/img/screenshot-letter.png)

| Find wording | Review and download |
| --- | --- |
| ![A dialog of phrases for public health nurses, with blanks to fill in highlighted](assets/img/screenshot-phrases.png) | ![The review step with things to fix above the download buttons](assets/img/screenshot-review.png) |

## Run it

There is nothing to install: use the [live site](https://jdc724.github.io/public-health-resume-studio/). To run your own copy, you need [Node.js](https://nodejs.org/) 20 or later. The site is plain HTML, CSS and JavaScript with no framework and no outside requests.

```sh
npm install
npm start          # http://127.0.0.1:8080/
```

To put it online, copy the files to any web server, or turn on GitHub Pages for the `main` branch. GitHub Pages needs a public repository or a paid GitHub plan.

To use your own content, edit [`assets/js/data.js`](assets/js/data.js), set your address in [`site.json`](site.json), replace or remove the `connect` message there, and run `npm run build`.

## Development

```sh
npm run build      # refresh generated pages after editing content
npm run validate   # content, checks, posting match and internal links
npm test           # features and accessibility, in a real browser
npm run samples    # export sample resumes to samples/
npm run links      # outside links
```

```text
index.html             The app
assets/js/data.js      Job guides, phrases, credentials, posting terms and examples
assets/js/resume.js    Resume structure, checks and posting match
assets/js/pdf.js       Tagged PDF export
assets/js/docx.js      Word export
assets/js/app.js       Forms, preview and saved resumes
scripts/guide.mjs      Guide to accessible resumes
roles/, guide/         Generated pages
scripts/               Build, checks and tests
site.json              Site address and last-reviewed date
```

## Accessibility

**The site** targets WCAG 2.1 AA. Every page and every step is tested with [axe-core](https://github.com/dequelabs/axe-core) at desktop and phone widths, in light and dark themes.

**The PDFs** target PDF/UA-1. Sample resumes and cover letters in every design are tested with [veraPDF](https://verapdf.org/) on every change, including an empty resume and one with very long and accented text. The files have tagged headings and lists, a logical reading order, described links, bookmarks, a language and a title. Photos have a text description. [PAC](https://pac.pdf-accessibility.org/) runs only on Windows, so it isn't part of the automated tests. These samples haven't been opened in PAC yet.

The PDF typefaces cover Latin letters. Public Sans and Source Serif also cover Vietnamese. If a resume uses other characters, the app says which ones and suggests the Word file.

Automated tests can't find every barrier, so please report any you meet.

## Privacy

Resumes are saved in the browser's local storage. Photos stay there too, and hidden details such as location are removed when you add one. They aren't sent anywhere, don't follow you to another device, and are lost if browser data is cleared. Use **My resumes** to download a backup. On a shared computer, use **Delete everything** when you finish.

## License and credits

Code is under the [MIT License](LICENSE). Guides, phrases and letter templates, meaning `assets/js/data.js`, `scripts/guide.mjs` and the pages generated from them, are under [CC BY 4.0](LICENSE-CONTENT). To credit them: "Public Health Resume Studio by jdc724, CC BY 4.0", with a link to this repository. Resumes and letters you build are yours to use without credit.

The typefaces are [Public Sans](https://public-sans.digital.gov/) ([license](assets/fonts/OFL.txt)), [Source Serif 4](https://github.com/adobe-fonts/source-serif) ([license](assets/fonts/OFL-SourceSerif4.txt)) and [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) ([license](assets/fonts/OFL-AtkinsonHyperlegibleNext.txt)), all under the SIL Open Font License. The font files are shortened versions. The face in the screenshots is a drawing. The photo of John Corbin isn't covered by either license. This is a companion to the [Public Health Skill Tree](https://github.com/jdc724/public-health-skill-tree). It is an independent project, not affiliated with or endorsed by the organizations it links to. The people and organizations in the example resumes are invented.
