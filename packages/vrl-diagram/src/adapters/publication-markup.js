import { escapeXml } from "@subvertic/vrl-render-svg";
import { publicationNotices } from "./publication-text.js";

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
  const width = Math.max(1000, Number(w));
  const rows = [];
  for (const line of notices) {
    const characters = Array.from(line);
    for (let index = 0; index < characters.length; index += 54) {
      rows.push(`<text x="16" y="${24 + rows.length * 23}">${escapeXml(characters.slice(index, index + 54).join(""))}</text>`);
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
  const html = `<!doctype html><html lang="${description.language}"><meta charset="utf-8"><title>${title}</title>
<style>pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}figure{overflow:auto;margin:0}</style>
<main><h1>${title}</h1><pre>${escapeXml(text)}</pre><figure>${image}</figure></main></html>`;
  return {html, text};
}
