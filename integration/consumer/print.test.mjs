import assert from "node:assert/strict";
import test, { before, after } from "node:test";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";
import { createRoutePublication } from "@subvertic/vrl-diagram";

const revision = "route-A", evidenceRevision = "e1";
const notes = { en: "Upper bank beside the old track. Follow the written description to the end of this synthetic note.",
  es: "Margen superior junto al antiguo sendero. Leer la descripción escrita hasta el final de esta nota sintética." };
let browser;
before(/**
 * Start the installed consumer's pinned print engine.
 * @responsibility coordinator
 * @returns {Promise<void>} Resolves after the owned browser starts.
 */ async () => { browser = await chromium.launch(); });
after(/**
 * Release all browser contexts on success and failure.
 * @responsibility coordinator
 * @returns {Promise<void>} Resolves on browser shutdown.
 */ async () => { await browser?.close(); });

/**
 * Construct a reviewed synthetic case with adjacent obstacles and deliberately stale evidence.
 * @responsibility coordinator
 * @param {string} language - English or Spanish, including localized authored prose.
 * @param {boolean} monochrome - Request the renderer's monochrome edition.
 * @returns {string} Complete offline HTML, including the actual companion, stamp and diagram.
 */
function edition(language, monochrome) {
  const source = `route Synthetic
start note="Gate-A"
rappel R1 height=50m rope=50m station=left redirections=1m:left,2m:right stages=1m+2m+47m
hazard H1 type=siphon note="${notes[language]}"
rappel R2 height=9m rope=unknown station=right
pool Norte depth=unknown
walk distance=20m flow=high
pool Sur depth=2m
exit note="Gate-B"`;
  const review = { revision, audience: "public", purpose: "complete", approvedSource: source };
  const evidence = {
    snapshot: { version: 1, routeRevision: revision, evidenceRevision, sources: [], records: [] },
    context: { routeRevision: revision, at: "2026-12-28T00:00:00Z", audience: "public", activity: "canyoning",
      publisher: "Example", contact: "Guide", reviewedAt: "2026-11-17T00:00:00Z", reviewBy: "2026-12-27T00:00:00Z", refreshFailed: true },
    policy: { routeRevision: revision, evidenceRevision, approvedSource: source, visibility: "public" }
  };
  return createRoutePublication(source, review, { evidence, diagram: { language, monochrome, style: "soft-terrain", flow: "rows", layout: { width: 320 } } }).artifact.html;
}

/**
 * Load a complete self-contained edition with all connectivity disabled.
 * @responsibility coordinator
 * @param {Object} t - Test context owning page cleanup.
 * @param {string} language - Author and renderer language.
 * @param {boolean} monochrome - Whether to request monochrome and suppress background layers.
 * @returns {Promise<Object>} Loaded offline page at phone width.
 */
async function loadEdition(t, language, monochrome) {
  const page = await browser.newPage({ offline: true, viewport: { width: 320, height: 700 }, deviceScaleFactor: 1 });
  t.after(/**
   * Close the isolated page and its context even on failed observations.
   * @responsibility coordinator
   * @returns {Promise<void>} Resolves when the page is released.
   */ () => page.close());
  await page.setContent(edition(language, monochrome));
  if (monochrome) await page.addStyleTag({ content: "svg>rect,.vrl-row-wash{fill:none!important}" });
  return page;
}

/**
 * Observe actual painted text per source owner, physical marks and both ends of every continuation.
 * @responsibility computation
 * @returns {Object} Independent reading-order and clipping evidence at the current media settings.
 */
function observation() {
  const figure = document.querySelector("figure"), svg = figure.querySelector("svg[data-vrl-flow]");
  const view = svg.viewBox.baseVal, origin = new DOMPoint(view.x, view.y).matrixTransform(svg.getScreenCTM());
  const end = new DOMPoint(view.x + view.width, view.y + view.height).matrixTransform(svg.getScreenCTM());
  const clipped = [], links = [], sides = [], words = [];
  for (const marker of svg.querySelectorAll(".vrl-continuation")) {
    const box = marker.getBoundingClientRect();
    if (box.left < origin.x || box.right > end.x || box.bottom > end.y ||
        box.top < origin.y || !marker.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) clipped.push(marker.dataset.code);
    links.push([marker.closest(".vrl-row").dataset.section, marker.dataset.code, marker.dataset.role, marker.dataset.section, marker.textContent]);
  }
  for (const line of svg.querySelectorAll(".vrl-row-station")) sides.push(Math.sign(line.getPointAtLength(0).x - 68));
  for (let owner = 0; owner < 8; owner++) {
    const parts = [];
    for (const text of svg.querySelectorAll(`text[data-element="${owner}"]`)) {
      if (text.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) parts.push(text.textContent);
    }
    words.push(parts.join("").replace(/\s+/g, ""));
  }
  const stamp = [];
  let rightmost = 0;
  for (const text of figure.querySelectorAll("figure > svg > g:first-of-type text")) {
    if (text.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) stamp.push(text.textContent);
    rightmost = Math.max(rightmost, text.getBoundingClientRect().right - figure.getBoundingClientRect().left);
  }
  return { words, stamp: stamp.join(""), sides, clipped, links, viewport: [figure.clientWidth, figure.scrollWidth, end.x - origin.x, end.y - origin.y, Math.ceil(rightmost)] };
}

/**
 * Trace each half of A–F to the independently expected numbered neighbor and verify owner-specific words.
 * @responsibility computation
 * @param {Object} observed - Measured DOM facts without hidden descriptions.
 * @param {string} language - Expected language for the bilingual trial.
 * @returns {string[]} Specific failed observations, with no inferred practitioner judgment.
 */
function problems(observed, language) {
  const es = language === "es", result = [...observed.clipped];
  const required = [["Gate-A"], ["R1", es ? "Etapa 1: 1m" : "Stage 1: 1m", es ? "Etapa 2: 2m" : "Stage 2: 2m",
    es ? "Etapa 3: 47m" : "Stage 3: 47m", es ? "1m izq" : "1m L", es ? "2m der" : "2m R"],
    ["H1", "siphon", notes[language]], ["R2", es ? "cuerda declarada: desconocido" : "declared rope: unknown"],
    ["Norte", es ? "poza: desconocido" : "depth: unknown"], ["W1", "20m"], ["Sur", "2m"], ["Gate-B"]];
  for (const [owner, expected] of required.entries()) for (const fact of expected) if (!observed.words[owner].includes(fact.replace(/\s+/g, ""))) result.push(fact);
  for (const word of [revision, es ? "Evidencia e1" : "Evidence e1", es ? "revisión vencida" : "stale",
    es ? "Falló la actualización" : "Refresh failed", "VRL_ROPE_LENGTH_UNKNOWN"]) if (!observed.stamp.includes(word)) result.push(word);
  if (observed.sides.join() !== "-1,-1,1,1") result.push("station");
  if (observed.links.length !== 12) result.push("continuation count");
  for (const [index, [owner, code, role, section, text]] of observed.links.entries()) {
    const from = Math.floor(index / 2) + 1, out = index % 2 === 0;
    const expected = String.fromCharCode(64 + from);
    const next = String(out ? from + 1 : from);
    if (code !== expected || role !== (out ? "out" : "in") || section !== next || Number(owner) !== (out ? from : from + 1) ||
        !text.startsWith(expected + " ") || !text.endsWith(" " + next)) result.push("link " + code);
  }
  return result;
}

/**
 * Emit optional page-break evidence from real PDF text layers using a local development tool.
 * @responsibility coordinator
 * @param {Buffer} pdf - Single browser export retained in memory only.
 * @param {Object} settings - Browser, paper, locale and layout information for reproducibility.
 * @returns {string[]} Missing post-pagination facts. The per-page record is printed for separate inspection.
 * @throws {Error} Poppler could not read the requested document or is unavailable.
 */
function printReceipt(pdf, settings) {
  const extracted = spawnSync("pdftotext", ["-layout", "-", "-"], { input: pdf, encoding: "utf8", timeout: 5000 });
  if (extracted.status !== 0) throw new Error(extracted.error?.message ?? extracted.stderr);
  const pages = [];
  for (const page of extracted.stdout.split("\f").slice(0, -1)) pages.push(page.trim().replace(/\s+/g, " "));
  console.log(JSON.stringify({ ...settings, pages }));
  const es = settings.language === "es";
  const text = pages.join("").replace(/\s+/g, ""), missing = [];
  for (const fact of ["route-A", "VRL_ROPE_LENGTH_UNKNOWN", "Gate-A", "Gate-B", "Norte", "Sur", notes[settings.language],
    es ? "Reunion: izquierda" : "Station: left", es ? "Reunion: derecha" : "Station: right",
    es ? "Etapa 3: 47m" : "Stage 3: 47m", es ? "Falló la actualización" : "Refresh failed",
    es ? "revisión vencida" : "stale", "H1: siphon", es ? "Norte profundidad de poza: desconocido" : "Norte pool depth: unknown",
    es ? "Sur profundidad de poza: 2m" : "Sur pool depth: 2m"]) {
    if (!text.includes(fact.replace(/\s+/g, ""))) missing.push(fact);
  }
  for (const [index, code] of [..."ABCDEF"].entries()) {
    if (!text.includes(code + (es ? "↓Continuaaltramo" : "↓Continuetosection") + (index + 2)) ||
        !text.includes(code + (es ? "→Desdeeltramo" : "→Fromsection") + (index + 1))) missing.push(code);
  }
  return missing;
}

for (const language of ["en", "es"]) for (const monochrome of [false, true]) {
  test(`offline phone and print media retain all observations ${language} monochrome=${monochrome}`, /**
   * Keep independent phone and pre-pagination layout observations separate from physical print claims.
   * @responsibility coordinator
   * @param {Object} t - Test context that owns the offline page.
   * @returns {Promise<void>} Resolves when phone observations and both paper exports have completed.
   */ async t => {
    const page = await loadEdition(t, language, monochrome);
    const phone = await page.evaluate(observation);
    const [available, scroll, drawing, , stamp] = phone.viewport;
    const fits = available === 320 && scroll <= available && drawing === 320 && stamp > 0 && stamp <= available;
    await page.emulateMedia({ media: "print" });
    const print = await page.evaluate(observation), generated = [];
    for (const format of ["A4", "Letter"]) {
      const pdf = await page.pdf({ format, scale: 1, printBackground: false, margin: { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" } });
      if (process.env.VRL_PRINT_RECEIPT === "1") generated.push(...printReceipt(pdf, { browser: browser.version(), language, monochrome, format, viewport: phone.viewport }));
      const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g);
      if (!pages || pages.length < 2) generated.push(format + " missing page breaks");
    }
    assert.deepEqual([fits, problems(phone, language), problems(print, language), generated], [true, [], [], []]);
  });
}

test("offline trial detects clipping, a broken link, orphaned depth, missing warning and reversed station", /**
 * Confirm that a correct surrounding text companion cannot mask damaged diagram content.
 * @responsibility coordinator
 * @param {Object} t - Test context owning the offline page.
 * @returns {Promise<void>} Resolves after each seeded fault is identified by its intended observation.
 */ async t => {
  const page = await loadEdition(t, "en", true);
  await page.evaluate(/**
   * Damage only visible content in the isolated browser without changing the compiled route.
   * @responsibility computation
   * @returns {void} Completes after inserting all independent negative controls.
   */ () => {
    document.querySelector(".vrl-continuation").setAttribute("transform", "translate(-100 0)");
    document.querySelector('[data-code="C"][data-role="in"]').dataset.section = "1";
    document.querySelector('text[data-element="6"]').remove();
    document.querySelector("figure > svg > g").style.visibility = "hidden";
    document.querySelector(".vrl-row-station").setAttribute("d", "M 80 10 L 80 24");
  });
  assert.deepEqual(problems(await page.evaluate(observation), "en"), ["A", "Sur", "route-A", "Evidence e1", "stale", "Refresh failed", "VRL_ROPE_LENGTH_UNKNOWN", "station", "link C"]);
});
