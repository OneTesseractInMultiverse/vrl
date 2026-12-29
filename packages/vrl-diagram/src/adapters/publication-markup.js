import { escapeXml } from "@subvertic/vrl-render-svg";
import { publicationNotices } from "./publication-text.js";

/**
 * Wrap the visible notice within the actual drawing width without splitting surrogate pairs.
 * @responsibility computation
 * @param {string} line - One unescaped notice or reviewer-supplied revision.
 * @param {number} width - Outer drawing width in CSS pixels, at least 320.
 * @returns {string[]} Ordered fragments retaining the complete text including spaces.
 */
function noticeRows(line, width) {
  const rows = [];
  const available = width - 32;
  let row = "", used = 0;
  for (const character of line) {
    const advance = character.codePointAt(0) > 0x024f ? 18 : 10;
    if (used + advance > available) {
      rows.push(row);
      row = "";
      used = 0;
    }
    row += character;
    used += advance;
  }
  rows.push(row);
  return rows;
}

/**
 * Reserve a separate header above the trusted diagram so warnings survive image extraction.
 * @responsibility computation
 * @param {string} svg - Complete built-in continuous or row SVG with explicit dimensions.
 * @param {string[]} notices - Stamp, companion requirement and warnings in source order.
 * @param {object} description - Localized title and full text equivalent.
 * @returns {string} Standalone nested image with a visible warning panel and accessible equivalent.
 */
function stampedImage(svg, notices, description) {
  const [,w,h] = / width="([\d.]+)" height="([\d.]+)"/.exec(svg);
  const width = Math.max(320, Number(w));
  const rows = [];
  for (const line of notices) {
    for (const part of noticeRows(line, width)) {
      rows.push(`<text x="16" y="${24 + rows.length * 23}">${escapeXml(part)}</text>`);
    }
  }
  const offset = rows.length * 23 + 15;
  const height = offset + Number(h);
  const equivalent = escapeXml([...notices, description.text].join("\n"));
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" lang="${description.language}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<title>${escapeXml(description.title)}</title><desc>${equivalent}</desc>
<rect width="${width}" height="${offset}" fill="white"/>
<g font-family="monospace" font-size="16" fill="black">${rows.join("")}</g>
<g transform="translate(0 ${offset})">${svg}</g></svg>`;
}

/**
 * Package a diagram with its required text companion without interpreting authored fields as markup.
 * @responsibility computation
 * @param {object} decision - Review stamp and original diagnostic records.
 * @param {object[]} elements - Source-ordered owners used to locate warnings.
 * @param {object} description - Localized description from the same compilation.
 * @param {string} svg - Trusted renderer output, never caller markup.
 * @param {object} evidence - Authorized edition or an empty text companion.
 * @param {string[]|null|undefined} blocks - Printable rows, null for oversized rows, undefined for continuous diagrams.
 * @returns {object} Self-contained HTML and the complete plain-text alternative.
 */
export function publicationDocument(decision, elements, description, svg, evidence, blocks) {
  const notices = publicationNotices(decision, elements, description.language, evidence);
  const companion = [description.text, evidence.text].join("\n").trimEnd();
  const text = [description.title, ...notices, companion].join("\n");
  const title = escapeXml(description.title);
  const image = stampedImage(svg, notices, description);
  const paper = blocks === undefined ? "" : paperTable(blocks, notices, companion, description);
  const html = `<!doctype html><html lang="${description.language}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}figure{overflow:auto;margin:0}
@media screen and (max-width:360px){body{margin:0}h1,pre{margin-inline:8px}}
@media print{figure{overflow:visible}pre{orphans:3;widows:3}}
${paper ? PRINT_STYLE : ""}</style>
<main><h1>${title}</h1><pre>${escapeXml(text)}</pre><figure>${image}</figure>${paper}</main></html>`;
  return {html, text};
}

// A 640 px table fits the narrower A4 content area. A 7-line heading at 15 px
// plus padding, rule and body spacing leaves room for an 832 px frame on Letter.
const PRINT_STYLE = `.vrl-print{display:none}
@media print{
  @page{margin:12mm;@bottom-right{content:counter(page) " / " counter(pages);font:10pt monospace}}
  body{margin:0;color:#111}
  main>h1,main>pre,main>figure{display:none}
  .vrl-print{display:table;table-layout:fixed;border-spacing:0;width:640px;margin:auto}
  .vrl-print thead{display:table-header-group;break-inside:avoid}
  .vrl-print th{text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/15px monospace;tab-size:1;padding:0 0 6px;border-bottom:2px solid}
  .vrl-print td{padding:6px 0 0;overflow-wrap:anywhere;white-space:pre-wrap;font:14px/19px system-ui,sans-serif}
  .vrl-print tr{break-inside:avoid}
  .vrl-print tbody tr:first-child{break-after:avoid}
  .vrl-print tbody tr:first-child td{font-weight:700;font-size:18px;line-height:24px}
  .vrl-print svg{display:block}
}`;

/**
 * Bound the repeated header independently of route size. Preserve every notice in the full companion.
 * @responsibility computation
 * @param {string[]} notices - Reviewed, localized warnings and source and evidence stamps.
 * @returns {string|null} Complete notice band or null when seven conservative lines are insufficient.
 */
function paperHeading(notices) {
  const lines = [];
  for (const notice of notices) {
    for (const line of notice.split(/[\r\n\u2028\u2029]/u)) {
      for (const fragment of noticeRows(line, 832)) lines.push(fragment);
      if (lines.length > 7) return null;
    }
  }
  return lines.join("\n");
}

/**
 * Build a paged print representation. A single over-height record suppresses the entire diagram on paper.
 * @responsibility computation
 * @param {string[]|null} blocks - Complete paper SVG fragments, or null when an owner exceeds the sheet.
 * @param {string[]} notices - Edition and warning records repeated in the table header.
 * @param {string} companion - Ordered route facts and approved evidence.
 * @param {object} description - Title and locale of the authorized edition.
 * @returns {string} A print-only table with one unbreakable diagram record per row.
 */
function paperTable(blocks, notices, companion, description) {
  const heading = paperHeading(notices);
  const fallback = description.language === "es" ? "Solo texto. Consulte la revisión y todos los avisos antes de usar esta copia." :
    "Text only. Read the revision and all warnings before using this copy.";
  const printable = blocks !== null && heading !== null;
  const repeated = heading ?? paperHeading([notices[0]]);
  const band = printable ? heading : [fallback, repeated].join("\n");
  const rows = [`<tr><td>${escapeXml(description.title)}</td></tr>`];
  const content = heading === null ? [...notices, companion].join("\n") : companion;
  for (const line of content.split("\n")) rows.push(`<tr><td>${escapeXml(line)}</td></tr>`);
  if (printable) {
    for (const block of blocks) rows.push(`<tr><td>${block}</td></tr>`);
  }
  return `<table class="vrl-print" role="presentation"><thead><tr><th class="vrl-print-notices">${escapeXml(band)}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}
