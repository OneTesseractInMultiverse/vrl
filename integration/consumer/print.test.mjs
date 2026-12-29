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
 * @param {boolean} print - Inspect the printed sheets instead of the screen image.
 * @returns {Object} Independent reading-order and clipping evidence at the current media settings.
 */
function observation(print = false) {
  const figure = document.querySelector(print ? ".vrl-print" : "figure");
  if (!figure?.checkVisibility()) throw new Error("Missing visible " + (print ? "print sheets" : "screen figure"));
  const clipped = [], links = [], sides = [], words = [];
  for (const marker of figure.querySelectorAll(".vrl-continuation")) {
    const svg = marker.ownerSVGElement;
    const view = svg.viewBox.baseVal, origin = new DOMPoint(view.x, view.y).matrixTransform(svg.getScreenCTM());
    const end = new DOMPoint(view.x + view.width, view.y + view.height).matrixTransform(svg.getScreenCTM());
    const box = marker.getBoundingClientRect();
    if (box.left < origin.x || box.right > end.x || box.bottom > end.y ||
        box.top < origin.y || !marker.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) clipped.push(marker.dataset.code);
    links.push([marker.closest(".vrl-row").dataset.section, marker.dataset.code, marker.dataset.role, marker.dataset.section, marker.textContent]);
  }
  for (const line of figure.querySelectorAll(".vrl-row-station")) sides.push(Math.sign(line.getPointAtLength(0).x - 68));
  for (let owner = 0; owner < 8; owner++) {
    const parts = [];
    for (const text of figure.querySelectorAll(`text[data-element="${owner}"]`)) {
      if (text.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) parts.push(text.textContent);
    }
    words.push(parts.join("").replace(/\s+/g, ""));
  }
  const stamp = [];
  let rightmost = 0;
  const selector = print ? ".vrl-print-notices" : "figure > svg > g:first-of-type text";
  for (const text of figure.querySelectorAll(selector)) {
    if (text.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) stamp.push(text.textContent);
    rightmost = Math.max(rightmost, text.getBoundingClientRect().right - figure.getBoundingClientRect().left);
  }
  const drawing = figure.querySelector("svg[data-vrl-flow]")?.getBoundingClientRect();
  return { words, stamp: stamp.join(""), sides, clipped, links,
    viewport: [figure.clientWidth, figure.scrollWidth, drawing?.width, drawing?.height, Math.ceil(rightmost)] };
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
 * Extract actual physical page boundaries. Never join the pages before checking a record.
 * @responsibility coordinator
 * @param {Buffer} pdf - Chromium output held in memory for one offline trial.
 * @returns {string[]} Page text in order, retaining blank sheets.
 * @throws {Error} Poppler is absent or cannot read the PDF.
 */
function extractPages(pdf) {
  const extracted = spawnSync("pdftotext", ["-layout", "-enc", "UTF-8", "-", "-"], { input: pdf, encoding: "utf8", timeout: 5000 });
  if (extracted.status !== 0) throw new Error(extracted.error?.message ?? extracted.stderr);
  const pages = [];
  for (const page of extracted.stdout.split("\f").slice(0, -1)) pages.push(page.trim().replace(/\s+/g, " "));
  return pages;
}

/**
 * Fix the expected page groups independently of layout sizes, page numbers and the renderer.
 * @responsibility computation
 * @param {string} language - Printed locale of the controlled route.
 * @returns {string[]} Ordered sections, each with its own incoming and outgoing links, followed by the complete legend.
 */
function pageGroups(language) {
  const es = language === "es";
  const groups = es ? [
    "Inicio S1 Gate-A",
    "Rapel R1 Altura fisica: 50m cuerda declarada: 50m desconocido / numero de anclajes desconocido Reunion: izquierda " +
      "Etapa 1: 1m Etapa 2: 2m Etapa 3: 47m Desviador 1: 1m izq Desviador 2: 2m der Peligro H1: siphon " + notes.es + " Cambio vertical: -50m",
    "Rapel R2 Altura fisica: 9m cuerda declarada: desconocido desconocido / numero de anclajes desconocido Reunion: derecha Cambio vertical: -9m",
    "Poza Norte profundidad de poza: desconocido",
    "Caminata W1 20m flujo: alto Distancia a pie comprimida: 20m",
    "Poza Sur profundidad de poza: 2m",
    "Salida E1 Gate-B"
  ] : [
    "Start S1 Gate-A",
    "Rappel R1 Physical height: 50m declared rope: 50m unknown / anchor count unknown Station: left " +
      "Stage 1: 1m Stage 2: 2m Stage 3: 47m Redirection 1: 1m L Redirection 2: 2m R Hazard H1: siphon " + notes.en + " Vertical change: -50m",
    "Rappel R2 Physical height: 9m declared rope: unknown unknown / anchor count unknown Station: right Vertical change: -9m",
    "Pool Norte pool depth: unknown",
    "Walk W1 20m flow: high Walking distance compressed: 20m",
    "Pool Sur pool depth: 2m",
    "Exit E1 Gate-B"
  ];
  for (const [index, group] of groups.entries()) {
    const incoming = index === 0 ? "" : "ABCDEF"[index - 1] + (es ? " → Desde el tramo " : " → From section ") + index;
    const outgoing = index === 6 ? "" : "ABCDEF"[index] + (es ? " ↓ Continua al tramo " : " ↓ Continue to section ") + (index + 2);
    groups[index] = incoming + (es ? "Tramo " : "Section ") + (index + 1) + group + outgoing;
  }
  groups.push(es ?
    "Lectura de las filas Flecha: sentido de progresion. Trazos cortos: limites de etapas. Rombos: desviadores. Trazos dobles: lado de reunion. " +
    "Zigzag: distancia a pie/a nado comprimida. El texto conserva los datos y cantidades declarados." :
    "Reading the rows Arrow: traversal direction. Short ticks: stage boundaries. Diamonds: redirections. Double ticks: station side. " +
    "Zigzag: compressed walking/swimming distance. Text retains declared facts and counts.");
  return groups;
}

/**
 * Describe the required leading band separately from repeated facts in the companion.
 * @responsibility computation
 * @param {string} language - Controlled publication language.
 * @returns {string} Heading with route, evidence and warning facts for every sheet.
 */
function pageHeading(language) {
  return language === "es" ?
    "Revisión de ruta · route-A · public · complete Consulte el texto adjunto. Evidencia e1 · revisión vencida · " +
    "2026-12-28T00:00:00Z Falló la actualización R2 · línea 5 · Longitud de cuerda desconocida [VRL_ROPE_LENGTH_UNKNOWN]" :
    "Route review · route-A · public · complete Read with the accompanying text. Evidence e1 · stale · " +
    "2026-12-28T00:00:00Z Refresh failed R2 · line 5 · Rope length unknown [VRL_ROPE_LENGTH_UNKNOWN]";
}

/**
 * Require each complete visual group exactly once on one sheet, retaining every sheet's warning context.
 * @responsibility computation
 * @param {string[]} pages - Per-page text from Poppler with physical breaks preserved.
 * @param {string} language - Expected output locale.
 * @returns {string[]} Missing, repeated, reordered or split material facts and unmarked pages.
 */
function paginationProblems(pages, language) {
  const failures = [], compact = [];
  if (pages.length < 2) failures.push("missing page breaks");
  const heading = pageHeading(language).replace(/\s+/g, "");
  for (const [page, text] of pages.entries()) {
    compact.push(text.replace(/\s+/g, ""));
    if (!compact[page].startsWith(heading)) failures.push(`page ${page + 1} missing heading`);
  }
  let previous = -1, offset = -1;
  for (const [index, group] of pageGroups(language).entries()) {
    const expected = group.replace(/\s+/g, "");
    const label = index === 7 ? "legend" : "section " + (index + 1);
    let count = 0;
    for (const [page, text] of compact.entries()) {
      const start = text.indexOf(expected);
      if (start < 0) continue;
      if (page < previous || (page === previous && start < offset)) failures.push(label + " out of order");
      count += text.split(expected).length - 1;
      previous = page;
      offset = start + expected.length;
    }
    if (count !== 1) failures.push(label + " complete copies: " + count);
  }
  return failures;
}

for (const language of ["en", "es"]) for (const monochrome of [false, true]) {
  test(`offline phone and print media retain all observations ${language} monochrome=${monochrome}`, /**
   * Inspect the screen drawing, print frames and actual PDF page boundaries for both paper sizes.
   * @responsibility coordinator
   * @param {Object} t - Test context that owns the offline page.
   * @returns {Promise<void>} Resolves when phone observations and both paper exports have completed.
   */ async t => {
    const page = await loadEdition(t, language, monochrome);
    const phone = await page.evaluate(observation);
    const [available, scroll, drawing, , stamp] = phone.viewport;
    const fits = available === 320 && scroll <= available && drawing === 320 && stamp > 0 && stamp <= available;
    await page.emulateMedia({ media: "print" });
    const print = await page.evaluate(observation, true), generated = [];
    for (const format of ["A4", "Letter"]) {
      const pdf = await page.pdf({ format, scale: 1, printBackground: false, margin: { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" } });
      const pages = extractPages(pdf);
      if (process.env.VRL_PRINT_RECEIPT === "1") console.log(JSON.stringify({ browser: browser.version(), language, monochrome, format, viewport: phone.viewport, pages }));
      for (const failure of paginationProblems(pages, language)) generated.push(format + " " + failure);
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

test("sheet checks reject a split owner, a split legend and a single unmarked page", /**
 * Seed independent breaks while retaining every word in the combined route.
 * @responsibility coordinator
 * @returns {void} Fails if the companion or another sheet can conceal a missing warning or a cut record.
 */ () => {
  const stamp = pageHeading("en");
  const pages = pageGroups("en");
  pages.splice(2, 1, ...pages[2].split(/(?=declared rope: unknown)/));
  const legend = pages.pop();
  pages.push(...legend.split(/(?=station side)/));
  for (const [index, text] of pages.entries()) pages[index] = (index === 1 ? stamp.replace("VRL_ROPE_LENGTH_UNKNOWN", "") : stamp) + text;
  assert.deepEqual(paginationProblems(pages, "en"), ["page 2 missing heading", "section 3 complete copies: 0", "legend complete copies: 0"]);
});

test("companion text cannot conceal damage to a print heading or pool record", /**
 * Corrupt the printed table while retaining the source, screen rendering and complete companion.
 * @responsibility coordinator
 * @param {Object} t - Test context owning the isolated browser page.
 * @returns {Promise<void>} Fails if an orphaned pool or a repeated warning absent from page one is overlooked.
 */ async t => {
  const page = await loadEdition(t, "en", true);
  await page.emulateMedia({ media: "print" });
  await page.evaluate(/**
   * Remove only the print band's warning code and the visual record of Sur's depth.
   * @responsibility coordinator
   * @returns {void} Leaves the attached text and all other visual groups unchanged.
   */ () => {
    const heading = document.querySelector(".vrl-print-notices");
    heading.textContent = heading.textContent.replace("VRL_ROPE_LENGTH_UNKNOWN", "");
    document.querySelector('.vrl-print .vrl-row[data-section="6"] text[data-element="6"]:last-of-type').remove();
  });
  const pdf = await page.pdf({ format: "A4", margin: { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" } });
  const pages = extractPages(pdf);
  const expected = [];
  for (let i = 1; i <= pages.length; i++) expected.push("page " + i + " missing heading");
  expected.push("section 6 complete copies: 0");
  assert.deepEqual(paginationProblems(pages, "en"), expected);
});

test("a multi-sheet note keeps the complete text and repeats the fallback and warning", /**
 * Exercise actual Letter pagination for a single record taller than a sheet.
 * @responsibility coordinator
 * @param {Object} t - Offline browser page cleanup owner.
 * @returns {Promise<void>} Fails on lost text, unmarked pages or a misleading partial diagram.
 */ async t => {
  const page = await loadEdition(t, "en", false);
  const source = 'route Long\nstart\nrappel R1 height=2m rope=unknown note="' + "Rock ".repeat(1200) + 'ENDNOTE"\nexit note="Gate-B"';
  const review = {revision:"route-C", audience:"public", purpose:"complete", approvedSource:source};
  const diagram = {flow:"rows", style:"soft-terrain", layout:{width:320}};
  await page.setContent(createRoutePublication(source, review, {diagram}).artifact.html);
  const pdf = await page.pdf({format:"Letter", margin:{top:"12mm",bottom:"12mm",left:"12mm",right:"12mm"}});
  const pages = extractPages(pdf);
  let marked = 0;
  for (const text of pages) {
    if (text.startsWith("Text only.") && text.includes("route-C") && text.includes("VRL_ROPE_LENGTH_UNKNOWN")) marked++;
  }
  const body = pages.join("").replace(/\s+/g,"");
  assert.deepEqual([pages.length > 1, marked, body.split("Rock").length - 1, body.includes("ENDNOTE"), body.includes("Gate-B"), body.includes("Section1")],
    [true, pages.length, 1200, true, true, false]);
});
