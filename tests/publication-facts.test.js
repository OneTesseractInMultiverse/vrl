import test from "node:test";
import assert from "node:assert/strict";
import { compileRoute } from "@subvertic/vrl-core";
import { renderTopoSvg, renderStationTick, resolveTheme } from "@subvertic/vrl-render-svg";
import { documentFor } from "./helpers/svg-bounds.js";

const continuous = [{}, { style: "soft-terrain" }];
const modes = [...continuous, { style: "soft-terrain", flow: "rows" }, { style: "soft-terrain", flow: "rows", monochrome: true }];

/**
 * Compile a synthetic route and parse the standalone SVG into XML for independent checks.
 * @responsibility coordinator
 * @param {string} body - Element declarations following the synthetic route name.
 * @param {Object} options - Renderer options for the view under test.
 * @returns {Document} Parsed SVG including its independent accessible description.
 */
function diagram(body, options) {
  const result = compileRoute(`route Synthetic\n${body}`);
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
        for (const text of labels(diagram(body, { ...view, language }))) if (/^(Station|Reunion):/.test(text)) actual.push(text);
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
