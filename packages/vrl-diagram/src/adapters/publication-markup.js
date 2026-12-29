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
 * @returns {object} Self-contained HTML and the complete plain-text alternative.
 */
export function publicationDocument(decision, elements, description, svg, evidence) {
  const notices = publicationNotices(decision, elements, description.language, evidence);
  const text = [description.title, ...notices, description.text, evidence.text].join("\n").trimEnd();
  const title = escapeXml(description.title);
  const image = stampedImage(svg, notices, description);
  const html = `<!doctype html><html lang="${description.language}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}figure{overflow:auto;margin:0}
@media screen and (max-width:360px){body{margin:0}h1,pre{margin-inline:8px}}
@media print{figure{overflow:visible}pre{orphans:3;widows:3}}</style>
<main><h1>${title}</h1><pre>${escapeXml(text)}</pre><figure>${image}</figure></main></html>`;
  return {html, text};
}
