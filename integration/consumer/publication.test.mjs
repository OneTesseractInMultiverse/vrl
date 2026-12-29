import assert from "node:assert/strict";
import test, { before, after } from "node:test";
import { chromium } from "playwright";
import { compileRoute } from "@subvertic/vrl-core";
import { renderTopoSvg } from "@subvertic/vrl-render-svg";
import { observeExports } from "./export-support.mjs";

const clean = { clipped: [], hidden: [], overlaps: [], references: [], duplicates: [], small: [] };
const soft = { style: "soft-terrain" };
const rows = { ...soft, flow: "rows" };
const views = [{}, soft, rows, { ...rows, monochrome: true }, { ...soft, symbols: "annotations" }, { symbols: "icons" }];
const control = `route Synthetic
metadata entrance_elevation=100m exit_elevation=90m
start note="Gate A"
rappel R1 height=10m rope=20m station=left redirection=3m:center
hazard H1 type=siphon note="Near inlet"
pool North depth=2m
exit`;
let browser;
before(/**
 * Start the consumer profile's pinned browser once for this synthetic fixture.
 * @responsibility coordinator
 * @returns {Promise<void>} Resolves after the owned Chromium instance is ready.
 */ async () => { browser = await chromium.launch(); });
after(/**
 * Close the owned process and any remaining contexts after all observations.
 * @responsibility coordinator
 * @returns {Promise<void>} Resolves when all owned browser resources are released.
 */ async () => { await browser?.close(); });

/**
 * Keep each document isolated and offline, with no network or filesystem fixture service.
 * @responsibility coordinator
 * @param {Object} t - Test context owning page cleanup.
 * @returns {Promise<Object>} Chromium page with a fixed phone viewport and device scale.
 */
async function offlinePage(t) {
  const page = await browser.newPage({ offline: true, viewport: { width: 320, height: 700 }, deviceScaleFactor: 1 });
  t.after(/**
   * Release the page and its automatically created browser context.
   * @responsibility coordinator
   * @returns {Promise<void>} Resolves after resource cleanup.
   */ () => page.close());
  return page;
}

/**
 * Render a namespaced standalone drawing from one compiler result in the installed consumer.
 * @responsibility coordinator
 * @param {string} source - Synthetic document changing one fact.
 * @param {Object} view - Requested flow, style and localized presentation.
 * @param {number} index - Document-unique suffix for inline comparisons.
 * @returns {string} Standalone product SVG with no legend text to mask absent owner labels.
 */
function drawing(source, view, index) {
  const { model, layout } = compileRoute(source, { layout: { width: 320 } });
  return renderTopoSvg(model, layout, { ...view, legend: false, idPrefix: `case-${index}` });
}

/**
 * Read painted owner words and independently measure left/right stroke positions.
 * @responsibility computation
 * @returns {Object[]} Ordered observations excluding every title, description and accessibility label.
 */
function paintedFacts() {
  const result = [];
  for (const svg of document.querySelectorAll("body > svg")) {
    const words = [], ticks = [];
    for (const [index, kind] of ["start", "rappel", "hazard", "pool", "exit"].entries()) {
      const parts = [];
      for (const text of svg.querySelectorAll(`.vrl-node-${kind} text, text[data-element="${index}"]`)) {
        if (text.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) parts.push(text.textContent);
      }
      words.push(parts.join(" ").replace(/\s+/g, " "));
    }
    for (const text of svg.querySelectorAll(".vrl-redirection-anchor text")) words[1] += ` ${text.textContent}`;
    for (const line of svg.querySelectorAll(".vrl-station-tick:not(.vrl-station-tick-clearance) line")) {
      ticks.push(Math.sign(line.x2.baseVal.value - line.x1.baseVal.value));
    }
    for (const line of svg.querySelectorAll(".vrl-row-station")) ticks.push(Math.sign(line.getPointAtLength(0).x - 68));
    result.push({ words, ticks });
  }
  return result;
}

/**
 * Read browser-exposed image descriptions independently of any visual selectors.
 * @responsibility coordinator
 * @param {Object} page - Loaded document containing the controlled comparisons.
 * @returns {Promise<string[]>} Accessible image descriptions in document order.
 */
async function accessibleFacts(page) {
  const session = await page.context().newCDPSession(page);
  const tree = await session.send("Accessibility.getFullAXTree");
  await session.detach();
  const descriptions = [];
  for (const node of tree.nodes) if (!node.ignored && node.role?.value === "image") descriptions.push(node.description?.value);
  return descriptions;
}

for (const language of ["en", "es"]) for (const view of views) {
  const es = language === "es";
  const pairs = [
    ["left", "floor", "tree", 1, es ? "suelo" : "floor", es ? "arbol" : "tree"],
    ["center", "center", "unknown", 1, es ? "3m centro" : "3m center", es ? "3m desconocido" : "3m unknown"],
    ["siphon", "siphon", "dam", 2, "siphon", es ? "represa" : "dam"],
    ["North", "North", "South", 3, "North", "South"],
    ["Gate A", "Gate A", "Gate B", 0, "Gate A", "Gate B"],
    ["left", "left", "right", 1, es ? "izquierda" : "left", es ? "derecha" : "right"]
  ];
  test(`painted and accessible controlled pairs ${language} ${JSON.stringify(view)}`, /**
   * Change one fact per pair, keeping all other owners and measured geometry fixed.
   * @responsibility coordinator
   * @param {Object} t - Test context owning the offline browser page.
   * @returns {Promise<void>} Resolves once paired visible and accessible facts and controls match the independent expectations.
   */ async t => {
    const page = await offlinePage(t);
    const samples = [], problems = [];
    for (const [key, a, b] of pairs) for (const changed of [a, b]) {
      samples.push(drawing(control.replace(key, changed), { ...view, language }, samples.length));
    }
    await page.setContent(samples.join(""));
    const painted = await page.evaluate(paintedFacts), accessible = await accessibleFacts(page);
    for (const [index, [key, , , owner, first, second]] of pairs.entries()) {
      for (const [offset, expected] of [first, second].entries()) {
        const n = index * 2 + offset;
        const visible = painted[n]?.words[owner] ?? "";
        const other = offset ? first : second;
        if (!visible.includes(expected) || visible.includes(other)) problems.push([key, expected, "paint", visible]);
        if (!accessible[n]?.includes(expected) || accessible[n].includes(other)) problems.push([key, expected, "description", accessible[n]]);
      }
    }
    assert.deepEqual([problems, painted[0].ticks, painted[1].ticks, painted[10].ticks, painted[11].ticks, await page.evaluate(observeExports)],
      [[], [], [], [-1, -1], [1, 1], clean]);
  });
}

/**
 * Measure labels with actual browser fonts, independently of the renderer's conservative envelopes.
 * @responsibility computation
 * @returns {Object} Owner, technical labels in visual reading order and every overlapping pair.
 */
function measuredLabels() {
  const labels = [], overlaps = [];
  for (const text of document.querySelectorAll(".vrl-technical-key, .vrl-rappel-stage-label, .vrl-redirection-anchor text")) {
    const box = text.getBoundingClientRect();
    for (const other of labels) {
      if (Math.min(box.right, other.box.right) > Math.max(box.left, other.box.left) &&
          Math.min(box.bottom, other.box.bottom) > Math.max(box.top, other.box.top)) overlaps.push([text.textContent, other.value]);
    }
    // Font descenders differ across platforms. Compare the actual painted baselines,
    // retaining the full glyph boxes above for the independent collision check.
    const baseline = text.getStartPositionOfChar(0).matrixTransform(text.getScreenCTM()).y;
    labels.push({ box, baseline, value: text.textContent });
  }
  const ordered = [];
  for (const item of labels.sort(/**
   * Read top to bottom and then left to right on each baseline.
   * @responsibility computation
   * @param {Object} a - First measured label with its box.
   * @param {Object} b - Second measured label with its box.
   * @returns {number} Physical baseline and column comparison.
   */ (a, b) => a.baseline - b.baseline || a.box.left - b.box.left)) ordered.push(item.value);
  return { ordered, overlaps };
}

for (const view of [{}, soft, { ...soft, symbols: "annotations" }]) {
  test(`dense technical labels fit and read in owner order ${JSON.stringify(view)}`, /**
   * Require the owner key and exact ordered stage/redirection values at a short interval.
   * @responsibility coordinator
   * @param {Object} t - Test context owning the offline browser page.
   * @returns {Promise<void>} Resolves when no measured text overlaps or escapes its SVG.
   */ async t => {
    const page = await offlinePage(t);
    await page.setContent(drawing("route Synthetic\nrappel R1 height=50m rope=50m redirections=1m:left,2m:right stages=1m+2m+47m", view, 0));
    assert.deepEqual([await page.evaluate(measuredLabels), await page.evaluate(observeExports)],
      [{ ordered: ["R1", "Stage 1", "1m", "Stage 2", "2m", "Stage 3", "47m", "Redirection 1", "1m L", "Redirection 2", "2m R"], overlaps: [] }, clean]);
  });
}
