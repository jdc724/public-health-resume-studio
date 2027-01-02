'use strict';
// Writes an accessible Word file: real headings, real lists, named links, language and title.
const Docx = (() => {
  const enc = new TextEncoder();
  const x = (s) =>
    String(s)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
      .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- a minimal zip file ---------- */
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (bytes) => {
    let c = 0xffffffff;
    for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  function zip(files) {
    const parts = [];
    const index = [];
    let at = 0;
    const record = (size, write) => {
      const v = new DataView(new ArrayBuffer(size));
      write(v);
      return new Uint8Array(v.buffer);
    };
    for (const [name, body] of files) {
      const n = enc.encode(name);
      const data = typeof body === 'string' ? enc.encode(body) : body;
      const sum = crc(data);
      const common = (v, o) => {
        v.setUint16(o, 20, true);
        v.setUint16(o + 2, 0x0800, true);
        v.setUint16(o + 8, 0x21, true); // 1 January 1980, so equal answers give equal files
        v.setUint32(o + 10, sum, true);
        v.setUint32(o + 14, data.length, true);
        v.setUint32(o + 18, data.length, true);
        v.setUint16(o + 22, n.length, true);
      };
      const start = at;
      const head = record(30, (v) => (v.setUint32(0, 0x04034b50, true), common(v, 4)));
      parts.push(head, n, data);
      at += 30 + n.length + data.length;
      index.push(
        record(
          46,
          (v) => (
            v.setUint32(0, 0x02014b50, true),
            v.setUint16(4, 20, true),
            common(v, 6),
            v.setUint32(42, start, true)
          ),
        ),
        n,
      );
    }
    const size = index.reduce((s, b) => s + b.length, 0);
    const end = record(22, (v) => {
      v.setUint32(0, 0x06054b50, true);
      v.setUint16(8, files.length, true);
      v.setUint16(10, files.length, true);
      v.setUint32(12, size, true);
      v.setUint32(16, at, true);
    });
    return new Blob([...parts, ...index, end], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  }

  /* ---------- document parts ---------- */
  const W =
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const run = (t, pr = '') =>
    `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const runs = (list, pr = '') =>
    list.map((r) => run(r.t, pr + (r.kind === 'blank' ? '<w:highlight w:val="yellow"/>' : ''))).join('');
  const para = (style, inner) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${inner}</w:p>`;

  // Word gets one column, because side columns there need tables or text boxes, which read badly.
  // The header takes the column's color instead.
  const headOf = (look) => (look.col ? { solid: 'band', tint: 'tint' }[look.fill] : look.head);
  // A photo in line with the text, so it has a clear place in the reading order.
  const picture = ({ alt }, round) =>
    `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="1005840" cy="1005840"/><wp:docPr id="1" name="Photo" descr="${x(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Photo" descr="${x(alt)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="photo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1005840" cy="1005840"/></a:xfrm><a:prstGeom prst="${round ? 'ellipse' : 'rect'}"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

  // Sizes are half points, spacing is twentieths of a point.
  function styles({ look, size, color, pale, width, font }) {
    const line = Math.round(look.lead * 200);
    const name = look.name * 2;
    const h = Math.round(look.h * (size / 11) * 2);
    const mid = (on) => (on ? '<w:jc w:val="center"/>' : '');
    const center = mid(look.center);
    const borders = (sides) =>
      sides.length
        ? `<w:pBdr>${sides.map(([side, weight, space = 2, c = color]) => `<w:${side} w:val="single" w:sz="${weight}" w:space="${space}" w:color="${c}"/>`).join('')}</w:pBdr>`
        : '';
    const shade = (fill) => `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`;
    // Borders in the fill color give a shaded block its padding.
    const block = (fill, n) =>
      borders([
        ...['top', 'left', 'bottom', 'right'].map((side) => [side, 4, n, fill]),
        ['between', 4, 0, fill],
      ]) + shade(fill);
    const banded = { band: block(color, 8), tint: block(pale, 8) }[headOf(look)];
    const bar = look.head === 'side' ? borders([['left', 36, 8]]) : '';
    const nameBox =
      banded ?? (bar || borders({ strip: [['top', 48, 12]], double: [['top', 12, 8]] }[look.head] ?? []));
    const contactBox =
      banded ?? (bar || borders({ rule: [['bottom', 20, 6]], double: [['bottom', 12, 8]] }[look.head] ?? []));
    const secBox =
      {
        solid: block(color, 2),
        pill: block(color, 2),
        tint: block(pale, 2),
      }[look.sec] ??
      borders(
        {
          under: [['bottom', 6]],
          flank: [['bottom', 6]],
          over: [['top', 12, 4]],
          both: [
            ['top', 6],
            ['bottom', 6],
          ],
          thick: [['bottom', 18]],
          short: [['bottom', 18]],
          side: [['left', 32, 6]],
        }[look.sec] ?? [],
      );
    const nameColor = headOf(look) === 'band' ? 'FFFFFF' : color;
    const secColor = ['solid', 'pill'].includes(look.sec) ? 'FFFFFF' : color;
    const white = headOf(look) === 'band' ? '<w:rPr><w:color w:val="FFFFFF"/></w:rPr>' : '';
    return `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/><w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="${line}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/>${nameBox}<w:spacing w:after="${banded || bar ? 0 : 60}" w:line="240" w:lineRule="auto"/>${center}<w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="${nameColor}"/><w:sz w:val="${name}"/><w:szCs w:val="${name}"/></w:rPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="Contact"><w:name w:val="Contact"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${contactBox}<w:spacing w:after="${banded ? 120 : 0}"/>${center}</w:pPr>${white}</w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="Photo"><w:name w:val="Photo"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/>${banded ?? bar}<w:spacing w:after="${banded ? 0 : 80}" w:line="240" w:lineRule="auto"/>${center}</w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="BodyText"><w:name w:val="Body Text"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="180"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/>${secBox}<w:spacing w:before="${look.gap * 20}" w:after="80" w:line="240" w:lineRule="auto"/>${mid(look.centerSec)}<w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="${secColor}"/><w:sz w:val="${h}"/><w:szCs w:val="${h}"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="Employer"><w:name w:val="Employer and dates"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:tabs><w:tab w:val="right" w:pos="${width}"/></w:tabs></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="ListBullet"><w:name w:val="List Bullet"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="30"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:tabs><w:tab w:val="right" w:pos="${width}"/></w:tabs></w:pPr><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0B4F9E"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`;
  }
  const NUMBERING = `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:pStyle w:val="ListBullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="300" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

  function make(doc) {
    const { look } = doc;
    const color = look.color.slice(1).toUpperCase();
    const [pw, ph] = doc.paper.map((n) => Math.round(n * 20));
    const margin = look.margin * 20;
    const width = pw - 2 * margin;
    const links = [];
    const link = (c) => {
      links.push(c.url);
      return `<w:hyperlink r:id="link${links.length}" w:tooltip="${x(c.about)}"><w:r><w:rPr><w:rStyle w:val="Hyperlink"/>${headOf(look) === 'band' ? '<w:color w:val="FFFFFF"/>' : ''}</w:rPr><w:t>${x(c.t)}</w:t></w:r></w:hyperlink>`;
    };
    const body = [
      ...(doc.photo ? [para('Photo', picture(doc.photo, look.pic !== 'edge'))] : []),
      para('Heading1', runs(doc.name) + (doc.creds ? run(`, ${doc.creds}`, '<w:b w:val="0"/>') : '')),
    ];
    if (doc.contact.length)
      body.push(para('Contact', doc.contact.map((c) => (c.url ? link(c) : run(c.t))).join(run('  |  '))));
    if (doc.letter) {
      const l = doc.letter;
      const more = '<w:spacing w:before="200" w:after="200"/>';
      body.push(
        `<w:p><w:pPr><w:pStyle w:val="Normal"/>${more}</w:pPr>${run(l.date)}</w:p>`,
        ...l.to.map((t) => para('Normal', runs(t))),
        para('Heading2', runs(l.subject)),
        ...[l.greeting, ...l.paras].map((p) => para('BodyText', runs(p))),
        para('BodyText', run(l.sign)),
        para('Normal', l.name.map((r) => run(r.t, '<w:b/>')).join('')),
      );
    }
    for (const s of doc.sections) {
      body.push(para('Heading2', run(s.h)));
      for (const p of s.paras ?? []) body.push(para('Normal', runs(p)));
      (s.entries ?? []).forEach((e, i) => {
        const gap = i ? `<w:spacing w:before="${Math.round(look.gap * 12)}"/>` : '';
        body.push(`<w:p><w:pPr><w:pStyle w:val="Heading3"/>${gap}</w:pPr>${runs(e.title)}</w:p>`);
        if (e.org.length || e.dates)
          body.push(
            para(
              'Employer',
              runs(e.org) + (e.dates ? `${e.org.length ? '<w:r><w:tab/></w:r>' : ''}${run(e.dates)}` : ''),
            ),
          );
        if (e.note.length) body.push(para('Normal', runs(e.note)));
        for (const b of e.bullets) body.push(para('ListBullet', runs(b)));
      });
      for (const g of s.groups ?? [])
        body.push(para('Normal', (g.k ? run(`${g.k}: `, '<w:b/>') : '') + runs(g.v)));
      for (const i of s.items ?? []) body.push(para('ListBullet', runs(i)));
    }
    const field = (code) =>
      `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
    const type = (p, t) =>
      `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-${t}+xml"/>`;
    const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    const wml = 'officedocument.wordprocessingml.';
    return zip([
      [
        '[Content_Types].xml',
        `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>${type('/word/document.xml', `${wml}document.main`)}${type('/word/styles.xml', `${wml}styles`)}${type('/word/numbering.xml', `${wml}numbering`)}${type('/word/settings.xml', `${wml}settings`)}${type('/word/footer1.xml', `${wml}footer`)}${type('/word/footer2.xml', `${wml}footer`)}${type('/docProps/core.xml', 'package.core-properties')}</Types>`,
      ],
      [
        '_rels/.rels',
        `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
      ],
      [
        'docProps/core.xml',
        `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(doc.title)}</dc:title>${doc.author ? `<dc:creator>${x(doc.author)}</dc:creator>` : ''}<dc:language>en-US</dc:language></cp:coreProperties>`,
      ],
      [
        'word/document.xml',
        `${HEAD}<w:document ${W}><w:body>${body.join('')}<w:sectPr><w:footerReference w:type="default" r:id="footer"/><w:footerReference w:type="first" r:id="blank"/><w:pgSz w:w="${pw}" w:h="${ph}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="500" w:footer="480" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`,
      ],
      [
        'word/styles.xml',
        styles({
          look,
          size: look.size,
          color,
          pale: look.pale.slice(1).toUpperCase(),
          width,
          font: doc.wordFont,
        }),
      ],
      ['word/numbering.xml', NUMBERING],
      ...(doc.photo
        ? [
            [
              'word/media/photo.jpg',
              Uint8Array.from(atob(doc.photo.data.split(',')[1]), (c) => c.charCodeAt(0)),
            ],
          ]
        : []),
      [
        'word/settings.xml',
        `${HEAD}<w:settings ${W}><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
      ],
      [
        'word/footer1.xml',
        `${HEAD}<w:ftr ${W}>${para('Footer', `${run(doc.title)}<w:r><w:tab/></w:r>${run('Page ')}${field('PAGE')}${run(' of ')}${field('NUMPAGES')}`)}</w:ftr>`,
      ],
      ['word/footer2.xml', `${HEAD}<w:ftr ${W}>${para('Footer', '')}</w:ftr>`],
      [
        'word/_rels/document.xml.rels',
        `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="${REL}styles" Target="styles.xml"/><Relationship Id="numbering" Type="${REL}numbering" Target="numbering.xml"/><Relationship Id="settings" Type="${REL}settings" Target="settings.xml"/><Relationship Id="footer" Type="${REL}footer" Target="footer1.xml"/><Relationship Id="blank" Type="${REL}footer" Target="footer2.xml"/>${doc.photo ? `<Relationship Id="photo" Type="${REL}image" Target="media/photo.jpg"/>` : ''}${links.map((u, i) => `<Relationship Id="link${i + 1}" Type="${REL}hyperlink" Target="${x(u)}" TargetMode="External"/>`).join('')}</Relationships>`,
      ],
    ]);
  }
  return { make };
})();
