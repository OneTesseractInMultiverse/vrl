import test from "node:test";
import assert from "node:assert/strict";
import { compileRoute } from "@subvertic/vrl-core";
import { renderTopoSvg, renderStationTick, resolveTheme, formatTopoDetail } from "@subvertic/vrl-render-svg";
import { documentFor } from "./helpers/svg-bounds.js";

const continuous = [{}, { style: "soft-terrain" }];
const modes = [...continuous, { style: "soft-terrain", flow: "rows" }, { style: "soft-terrain", flow: "rows", monochrome: true }];

/**
 * Compile a synthetic route and parse the standalone SVG into XML for independent checks.
 * @responsibility coordinator
 * @param {string} body - Element declarations following the synthetic route name.
 * @param {Object} options - Renderer options for the view under test.
 * @param {number} width - Optional layout width in drawing units, defaulting to the compiler policy.
 * @returns {Document} Parsed SVG including its independent accessible description.
 */
function diagram(body, options, width) {
  const result = compileRoute(`route Synthetic\n${body}`, { layout: width ? { width } : {} });
  return documentFor(renderTopoSvg(result.model, result.layout, options));
}

/**
 * Select only painted labels, excluding titles, descriptions and data attributes.
 * @responsibility computation
 * @param {Document} doc - Renderer output parsed as an SVG document.
 * @returns {string[]} Text labels in painting order.
 */
function labels(doc) {
  const result = [];
  for (const item of doc.getElementsByTagName("text")) result.push(item.textContent);
  return result;
}

for (const [station, direction, spanish] of [
  ["left", -1, "izquierda"], ["right", 1, "derecha"], ["center", 0, "centro"],
  ["floor", 0, "suelo"], ["tree", 0, "arbol"], ["natural", 0, "natural"],
  ["unknown", 0, "desconocido"], [undefined, 0, undefined]
]) {
  const body = "rappel R1 height=20m rope=30m" + (station ? ` station=${station}` : "");
  for (const view of continuous) {
    test(`station stroke directions for ${station} in ${view.style ?? "classic"}`, /**
     * Compare signed offsets of the two foreground strokes with the declared station direction.
     * @responsibility coordinator
     * @returns {void} Completes when lateral stations alone have two correctly oriented strokes.
     */ () => {
      const strokes = [];
      for (const group of diagram(body, view).getElementsByTagName("g")) {
        if (group.getAttribute("class") !== "vrl-station-tick") continue;
        for (const line of group.getElementsByTagName("line")) strokes.push(Math.sign(line.getAttribute("x2") - line.getAttribute("x1")));
      }
      assert.deepEqual(strokes, direction ? [direction, direction] : []);
    });
    for (const [language, word] of [["en", `Station: ${station}`], ["es", `Reunion: ${spanish}`]]) {
      test(`station words for ${station} in ${view.style ?? "classic"} / ${language}`, /**
       * Verify that omitting a declaration differs from an explicit localized unknown.
       * @responsibility coordinator
       * @returns {void} Completes after comparing visible station facts independently of SVG metadata.
       */ () => {
        const actual = [];
        for (const text of labels(diagram(body, { ...view, language, legend: false }))) if (/^(Station|Reunion):/.test(text)) actual.push(text);
        assert.deepEqual(actual, station ? [word] : []);
      });
    }
  }
}
test("direct station renderer does not assume a side", /**
 * Exercise the low-level compatibility renderer with a non-directional declaration.
 * @responsibility coordinator
 * @returns {void} Completes when no stroke or clearance group was emitted.
 */ () => {
  assert.equal(renderStationTick({ x: 10, y: 20, element: { attributes: { station: "unknown" } } }, resolveTheme()), "");
});

const danger = 'hazard H1 type=siphon severity=critical note="Near second pool"';
test("continuous hazard identity survives a note and severity", /**
 * Verify a hazard remains recognizable in a printout without access to the SVG description.
 * @responsibility coordinator
 * @returns {void} Completes after checking the visible type attached to H1.
 */ () => {
  assert.ok(labels(diagram(danger, {})).includes("Hazard H1: siphon"));
});

for (const view of [...modes, { style: "soft-terrain", symbols: "annotations" }]) {
  for (const [language, hazard, severity, water] of [["en", "Hazard", "critical", "swift_water"], ["es", "Peligro", "critico", "agua activa"]]) {
    test(`hazard types stay with adjacent owners ${language} ${JSON.stringify(view)}`, /**
     * Compare typed hazards with and without notes and ensure a note-only hazard does not acquire a type.
     * @responsibility coordinator
     * @returns {void} Completes after confirming the visible labels contain each supplied fact once.
     */ () => {
      const body = `${danger}\nhazard H2 type=rockfall\nhazard H3 type=swift_water\nhazard H4 note="${"long ".repeat(20)}ending"`;
      const text = labels(diagram(body, { ...view, language, legend: false })).join(" ").replace(/\s+/g, " ");
      const actual = text.match(new RegExp(`${hazard} H\\d(?:: (?:siphon|rockfall|${water}))?|${severity}|Near second pool|ending`, "g"));
      assert.deepEqual(actual, [`${hazard} H1: siphon`, severity, "Near second pool", `${hazard} H2: rockfall`, `${hazard} H3: ${water}`, `${hazard} H4`, "ending"]);
    });
  }
}

for (const [attributes, expected] of [[{}, ""], [{ type: "snake" }, "snake"], [{ type: "snake", note: "Nearby" }, "Nearby"]]) {
  test(`standalone hazard detail preserves its compatibility fallback for ${JSON.stringify(attributes)}`, /**
   * Preserve the legacy helper used separately from a diagram that owns its hazard title.
   * @responsibility coordinator
   * @returns {void} Completes when the supplied note still takes precedence for this helper.
   */ () => {
    assert.equal(formatTopoDetail({ type: "hazard", attributes }), expected);
  });
}

for (const view of modes) {
  for (const language of ["en", "es"]) {
    for (const levels of ["", "entrance_elevation=100m", "exit_elevation=90m", "entrance_elevation=100m exit_elevation=90m"]) {
      test(`endpoint notes retain source order ${language} ${levels} ${JSON.stringify(view)}`, /**
       * Compare endpoint notes as separate painted text on each side of a technical feature.
       * @responsibility coordinator
       * @returns {void} Completes when both notes are shown exactly once on their respective endpoints.
       */ () => {
        const body = (levels ? `metadata ${levels}\n` : "") +
          'start S1 phase=approach note="Gate & path"\nrappel R1 height=10m rope=20m\nexit E1 phase=return note="Via <orchard>"';
        const doc = diagram(body, { ...view, language, legend: false });
        assert.deepEqual(labels(doc).join(" ").match(/Gate & path|R1|Via <orchard>/g), ["Gate & path", "R1", "Via <orchard>"]);
      });
    }
  }
}

for (const view of modes) {
  test(`long endpoint note survives a narrow diagram ${JSON.stringify(view)}`, /**
   * Verify wrapped literal text remains present exactly once, with a blank opposite endpoint.
   * @responsibility coordinator
   * @returns {void} Completes after comparing the note independently of inserted line breaks.
   */ () => {
    const note = "Restricted entrance access through the old orchard by the visitor center";
    const body = `metadata entrance_elevation=100m exit_elevation=90m\nstart note="${note}"\nrappel height=10m rope=20m\nexit`;
    const text = labels(diagram(body, view, 320)).join("").replace(/\s/g, "");
    assert.equal(text.split(note.replace(/\s/g, "")).length - 1, 1);
  });
}
