import { textBounds, unionBounds } from "./scene-bounds.js";
import { rowVocabulary } from "./row-facts.js";

/**
 * Sort intervals from left to right before testing each horizontal strip once.
 * @responsibility computation
 * @param {Object} a - First label envelope in drawing units.
 * @param {Object} b - Second label envelope in drawing units.
 * @returns {number} Signed difference between the left edges.
 */
function byLeftEdge(a, b) { return a.minX - b.minX; }

/**
 * Flag both owners whenever two stage or redirection envelopes meet. Each text label spans
 * only a bounded number of strips at its fixed font size, including clearance strokes.
 * @responsibility computation
 * @param {Array} segments - Prepared segments in source order with original marker positions.
 * @returns {Set} Technical segments needing a keyed list. Route geometry remains unchanged.
 */
function crowdedSegments(segments) {
  const strips = new Map();
  for (const segment of segments) {
    if (segment.kind !== "technical") continue;
    for (const item of [...segment.stages, ...segment.redirections]) {
      const box = textBounds(item.text, item.x, item.y, item.fontSize, item.anchor);
      const first = Math.floor(box.minY / 4);
      const count = Math.ceil((box.maxY - box.minY) / 4);
      for (let offset = 0; offset <= count; offset++) {
        const key = first + offset;
        if (!strips.has(key)) strips.set(key, []);
        strips.get(key).push({ minX: box.minX, maxX: box.maxX, segment });
      }
    }
  }
  const crowded = new Set();
  for (const strip of strips.values()) {
    let rightmost = null;
    for (const box of strip.sort(byLeftEdge)) {
      if (rightmost && box.minX < rightmost.maxX) {
        crowded.add(box.segment);
        crowded.add(rightmost.segment);
      }
      if (!rightmost || box.maxX > rightmost.maxX) rightmost = box;
    }
  }
  return crowded;
}

/**
 * Place a source-ordered keyed list beyond the entire existing diagram for crowded owners.
 * Keep boundary and diamond positions on the slope, relocating only the printed values.
 * @responsibility computation
 * @param {Array} segments - Renderer-owned technical and connection records.
 * @param {Object} content - Full envelope of the continuous diagram before relocation.
 * @param {string} language - Resolved display language for item names.
 * @returns {Object} New segment array, optional keys and enlarged content bounds.
 */
export function separateTechnicalLabels(segments, content, language) {
  const crowded = crowdedSegments(segments);
  const words = rowVocabulary(language);
  const x = content.maxX + 16;
  const keys = [], placed = [], envelopes = [content];
  let y = content.minY;
  for (const segment of segments) {
    if (!crowded.has(segment)) {
      placed.push(segment);
      continue;
    }
    y = Math.max(y + 34, segment.geometry.startY);
    keys.push({ x, y, text: segment.ownerId, fontSize: 11 });
    envelopes.push(textBounds(segment.ownerId, x, y, 11));
    const column = Math.max(textBounds(`${words.stage} ${segment.stages.length}`, x, y, 9).maxX,
      textBounds(`${words.redirection} ${segment.redirections.length}`, x, y, 9).maxX) + 8;
    const copy = { ...segment, stages: [], redirections: [] };
    for (const [kind, label] of [["stages", words.stage], ["redirections", words.redirection]]) {
      for (const [index, item] of segment[kind].entries()) {
        y += 28;
        const text = `${label} ${index + 1}`;
        const key = textBounds(text, x, y, 9);
        const value = { ...item, x: column, y, anchor: "start" };
        keys.push({ x, y, text, fontSize: 9 });
        copy[kind].push(value);
        envelopes.push(key, textBounds(item.text, value.x, y, item.fontSize));
      }
    }
    placed.push(copy);
  }
  return { segments: placed, technicalKeys: keys, contentBounds: unionBounds(envelopes) };
}
