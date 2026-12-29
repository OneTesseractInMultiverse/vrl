import test from "node:test";
import assert from "node:assert/strict";
import { compileRoute } from "@subvertic/vrl-core";
import { computeTopoScene, describeRoute, renderRouteText, renderTopoSvg, renderStationTick, resolveTheme, formatTopoDetail } from "@subvertic/vrl-render-svg";
import { documentFor, emittedBounds, clippedPrimitives } from "./helpers/svg-bounds.js";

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

test("direct station renderer rejects a nonfinite stroke before returning SVG", /**
 * Keep a lateral declaration while supplying an unusable drawing coordinate.
 * @responsibility coordinator
 * @returns {void} Completes when the serializer raises the documented numeric range error.
 */ () => {
  const node = { x: Infinity, y: 20, element: { attributes: { station: "left" } } };
  assert.throws(/**
   * Attempt to draw an explicitly left-hand station outside the finite coordinate range.
   * @responsibility coordinator
   * @returns {string} Station markup only if the invalid coordinate escapes validation.
   * @throws {RangeError} The horizontal endpoint is infinite.
   */ () => renderStationTick(node, resolveTheme()), RangeError);
});

test("direct station renderer rejects unsupported foreground paint", /**
 * Exercise paint validation on a visible station after successful placement and clearance.
 * @responsibility coordinator
 * @returns {void} Completes when the unsupported paint prevents a partial SVG result.
 */ () => {
  const node = { x: 10, y: 20, element: { attributes: { station: "right" } } };
  assert.throws(/**
   * Request a resource reference where only a supported paint token is accepted.
   * @responsibility coordinator
   * @returns {string} Station markup only if the paint policy regresses.
   * @throws {TypeError} The foreground references a resource.
   */ () => renderStationTick(node, { ...resolveTheme(), routeLine: "url(#external)" }), TypeError);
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

/**
 * Collect technical labels and their list keys from the serialized product.
 * @responsibility computation
 * @param {Document} doc - Parsed standalone drawing.
 * @returns {Element[]} Text elements containing the technical facts and their keys.
 */
function technicalText(doc) {
  const result = [];
  for (const item of doc.getElementsByTagName("text")) {
    if (["vrl-technical-key", "vrl-rappel-stage-label"].includes(item.getAttribute("class")) ||
        item.parentNode.getAttribute("class") === "vrl-redirection-anchor") result.push(item);
  }
  return result;
}

/**
 * Detect intersecting painted text without relying on the renderer’s positioning code.
 * @responsibility computation
 * @param {Element[]} items - Technical text elements for one synthetic route.
 * @returns {string[][]} Pairs of overlapping labels in paint order.
 */
function overlaps(items) {
  const result = [];
  for (const [index, first] of items.entries()) {
    const a = emittedBounds(first);
    for (const second of items.slice(index + 1)) {
      const b = emittedBounds(second);
      if (a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY) result.push([first.textContent, second.textContent]);
    }
  }
  return result;
}

for (const view of continuous) for (const language of ["en", "es"]) for (const shape of ["direct", "slab", "ladder"]) {
  for (const [stages, distances] of [["1m+2m+47m", "1m:left,2m:right"], ["24m+1m+1m+24m", "24m:left,25m:right"], ["47m+2m+1m", "48m:left,49m:right"]]) {
    const body = `start\nrappel R1 height=50m rope=50m shape=${shape} stages=${stages} redirections=${distances}\nexit`;
    const name = `${stages} ${shape} ${language} ${view.style ?? "classic"}`;
    test(`cluster labels do not intersect ${name}`, /**
     * A fitted drawing can still contain overprinted technical labels.
     * @responsibility coordinator
     * @returns {void} Completes when all serialized technical text envelopes are disjoint.
     */ () => {
      assert.deepEqual(overlaps(technicalText(diagram(body, { ...view, language }, 320))), []);
    });
    test(`cluster labels fit narrow bounds ${name}`, /**
     * Verify moved labels and their keys are included in the final viewport.
     * @responsibility coordinator
     * @returns {void} Completes after checking every primitive for clipping.
     */ () => {
      assert.deepEqual(clippedPrimitives(diagram(body, { ...view, language }, 320)), []);
    });
  }
}
test("dense annotation list keeps owner and order in Spanish", /**
 * Verify the visible key and value pairing independently of source ratios and descriptions.
 * @responsibility coordinator
 * @returns {void} Completes after confirming all stages and redirections remain readable.
 */ () => {
  const doc = diagram('rappel R1 height=50m rope=50m redirections=1m:left,2m:right stages=1m+2m+47m', { language: "es" });
  const lines = new Map();
  for (const item of technicalText(doc)) {
    const y = item.getAttribute("y");
    lines.set(y, [item.textContent, ...(lines.get(y) ?? [])]);
  }
  assert.deepEqual([...lines.values()], [["Etapa 1", "1m"], ["Etapa 2", "2m"], ["Etapa 3", "47m"], ["Desviador 1", "1m izq"], ["Desviador 2", "2m der"], ["R1"]]);
});

for (const view of modes) for (const [side, en, es] of [["center", "center", "centro"], ["unknown", "unknown", "desconocido"], ["", "unknown", "desconocido"]]) {
  for (const [language, word] of [["en", en], ["es", es]]) {
    const body = `rappel R1 height=20m rope=30m redirection=4m${side ? ":" + side : ""}`;
    const name = `${side || "omitted"} ${language} ${JSON.stringify(view)}`;
    test(`redirection text preserves ${name}`, /**
     * Compare the visible localized distance and position without checking hidden descriptions.
     * @responsibility coordinator
     * @returns {void} Completes after finding one visible distance with the expected side.
     */ () => {
      assert.equal(labels(diagram(body, { ...view, language })).join(" ").split(`4m ${word}`).length - 1, 1);
    });
    if (!view.flow) test(`redirection marker name preserves ${name}`, /**
     * Verify the accessible marker name independently from the overall description.
     * @responsibility coordinator
     * @returns {void} Completes when the marker names the declared position.
     */ () => {
      const names = [];
      for (const node of diagram(body, { ...view, language }).getElementsByTagName("g")) {
        if (node.getAttribute("class") === "vrl-redirection-anchor") names.push(node.getAttribute("aria-label"));
      }
      assert.deepEqual(names, [`${language === "es" ? "Anclaje de desvio" : "Redirection anchor"} 4m ${word}`]);
    });
  }
}

for (const view of [...modes, { style: "soft-terrain", symbols: "annotations" }]) {
  for (const [first, second] of [["North basin", "South"], ["South", "North basin"]]) {
    for (const [language, pool, ref, depth] of [["en", "Pool", "Pool reference", "pool depth"], ["es", "Poza", "Referencia de poza", "profundidad de poza"]]) {
      test(`pool identities pair with exact depths ${first} ${language} ${JSON.stringify(view)}`, /**
       * Compare forward and backward swim references with named, independently reordered pool records.
       * @responsibility coordinator
       * @returns {void} Completes after checking the visible sequence outside the accessibility description.
       */ () => {
        const body = `swim pool_ref="North basin"\npool "${first}" depth=2m\npool "${second}" depth=6m\nswim pool_ref="North basin"`;
        const visible = labels(diagram(body, { ...view, language, legend: false }, 320)).join("").replace(/\s/g, "");
        const expression = new RegExp(`${pool}(?:Northbasin|South)|${depth}:[26]m|${ref}:Northbasin`.replace(/\s/g, ""), "g");
        const expected = `${ref}:North basin|${pool} ${first}|${depth}: 2m|${pool} ${second}|${depth}: 6m|${ref}:North basin`;
        assert.deepEqual(visible.match(expression), expected.replace(/\s/g, "").split("|"));
      });
    }
  }
}
test("distinct pool label retains the literal reference ID", /**
 * Preserve both user-facing text and reference target when supplied separately by a caller.
 * @responsibility coordinator
 * @returns {void} Completes after finding a single visible title carrying both values.
 */ () => {
  const result = compileRoute("route Example\npool P1 depth=unknown\nswim pool_ref=P1");
  result.model.elements[0].label = "Upper";
  assert.ok(labels(documentFor(renderTopoSvg(result.model, result.layout))).includes("Pool Upper [P1]"));
});

const elevations = "metadata entrance_elevation=100m exit_elevation=80m\nstart\nwalk distance=15m\nrappel height=10m rope=20m\nswim distance=12m\nexit";
const profile = compileRoute(`route Synthetic\n${elevations}`);
const rows = { style: "soft-terrain", flow: "rows", legend: false };
test("interpolation produces the estimation warning", /**
 * Check the specific warning rather than relying on layout success.
 * @responsibility coordinator
 * @returns {void} Completes once the compiler reports underdetermination.
 */ () => {
  assert.equal(profile.diagnostics[0].code, "VRL_GEOMETRY_ELEVATIONS_ESTIMATED");
});
test("annotation and owner share unrounded estimates while technical motion stays exact", /**
 * Exercise provenance on endpoints, intermediate anchors and their annotations.
 * @responsibility coordinator
 * @returns {void} Completes after comparing the known signed change and all sources.
 */ () => {
  const { layout } = compileRoute(`route Synthetic\n${elevations.replace("rappel", "hazard type=siphon\nrappel")}`);
  const sources = [];
  for (const node of layout.nodes) sources.push(node.elevationSource);
  assert.deepEqual([sources, layout.nodes[2].elevationMeters, layout.segments[2].verticalDeltaMeters],
    [["declared", "estimated", "estimated", "estimated", "estimated", "declared"], 96.84210526315789, -10]);
});
for (const [language, qualifier] of [["en", "Estimated elevation"], ["es", "Elevacion estimada"]]) {
  test(`intermediate elevations carry local qualifiers in ${language}`, /**
   * Require one explicitly estimated, rounded value at each intermediate owner.
   * @responsibility coordinator
   * @returns {void} Completes after matching visible labels in reading order.
   */ () => {
    const values = [];
    for (const text of labels(diagram(elevations, { ...rows, language }))) if (/elev(ation|acion)( estimada)?:/i.test(text)) values.push(text);
    assert.deepEqual(values, [`${qualifier}: 97m`, `${qualifier}: 92m`, `${qualifier}: 82m`]);
  });
  test(`descriptions omit interpolated elevations in ${language}`, /**
   * Prevent both rounded and full-precision estimates from leaking into ordered text.
   * @responsibility coordinator
   * @returns {void} Completes after independently checking the accessible description.
   */ () => {
    const doc = diagram(elevations, { ...rows, language });
    assert.doesNotMatch(doc.getElementsByTagName("desc")[0].textContent, /\b(96|97|92|82)\b/);
  });
}
test("exact zero stays visible without an estimate qualifier", /**
 * Reconcile an exact ten-metre descent ending at zero.
 * @responsibility coordinator
 * @returns {void} Completes after checking the exit-side movement elevation.
 */ () => {
  const body = elevations.replace("100m", "10m").replace("80m", "0m");
  assert.ok(labels(diagram(body, rows)).includes("Elevation: 0m"));
});
test("one endpoint supplies no intermediate elevations", /**
 * Prevent schematic coordinates from being interpreted as elevations.
 * @responsibility coordinator
 * @returns {void} Completes once an incomplete profile yields no derived data.
 */ () => {
  const result = compileRoute(`route Synthetic\n${elevations.replace(" exit_elevation=80m", "")}`);
  assert.equal(result.layout.nodes[1].elevationSource, undefined);
});
test("inconsistent technical motion supplies no estimated workaround", /**
 * Check that a technical-only mismatch still blocks publication.
 * @responsibility coordinator
 * @returns {void} Completes after comparing the blocking diagnostic.
 */ () => {
  const result = compileRoute("route Synthetic\nmetadata entrance_elevation=100m exit_elevation=80m\nrappel height=10m rope=20m");
  assert.equal(result.diagnostics[0].code, "VRL_GEOMETRY_ELEVATIONS_INCONSISTENT");
});

const original = "route Synthetic\nrappel R1 height=10m rope=20m station=left redirection=1m:left stages=1m+9m";
const oldDocument = compileRoute(original);
for (const options of [{ style: "soft-terrain" }, rows]) {
  const mode = options.flow ?? "continuous";
  for (const [from, to] of [["rope=20m", "rope=40m"], ["station=left", "station=right"],
    ["1m:left", "8m:right"], ["1m+9m", "8m+2m"], ["rope=20m", "rope=20m flow=high"]]) {
    test(`${mode} rejects stale ${from} before drawing`, /**
     * Hold owner, height and geometry fixed while editing one authored fact.
     * @responsibility coordinator
     * @returns {void} Completes once incompatible model and layout pairs are rejected.
     */ () => {
      const current = compileRoute(original.replace(from, to));
      assert.throws(/**
       * Submit incompatible revisions through the public renderer.
       * @responsibility coordinator
       * @returns {string} Returns output only if the mismatch goes undetected.
       */ () => renderTopoSvg(current.model, oldDocument.layout, options), /match its facts/);
    });
  }
  test(`${mode} preserves independently reloaded pairs and attribute order does not matter`, /**
   * Verify that dictionary ordering and distinct object graphs cannot invalidate a compatible revision.
   * @responsibility coordinator
   * @returns {void} Completes after comparing standalone SVG bytes.
   */ () => {
    const { model, layout } = oldDocument;
    const copy = JSON.parse(JSON.stringify(model));
    copy.elements[0].attributes = Object.fromEntries(Object.entries(copy.elements[0].attributes).reverse());
    assert.equal(renderTopoSvg(copy, JSON.parse(JSON.stringify(layout)), options), renderTopoSvg(model, layout, options));
  });
  for (const part of ["point", "segment", "endpoint", "coordinates"]) {
    test(`${mode} rejects a stale ${part} even with matching nodes`, /**
     * Detect conflicting copies attached only to geometry, independent of node content.
     * @responsibility coordinator
     * @returns {void} Completes once a hidden geometry-only change fails.
     */ () => {
      const layout = JSON.parse(JSON.stringify(oldDocument.layout));
      const section = layout.segments[0];
      if (part === "coordinates") section.start.x++;
      else (part === "point" ? layout.points[0] : part === "segment" ? section : section.start).element.attributes.station = "right";
      assert.throws(/**
       * Pass a detached geometry edit to the public renderer.
       * @responsibility coordinator
       * @returns {string} Returns output only if the mismatch goes undetected.
       */ () => renderTopoSvg(oldDocument.model, layout, options), /ownership/);
    });
  }
}
test("equal total change does not permit stale endpoint elevations", /**
 * Distinguish profiles with identical technical heights and shifted datums.
 * @responsibility coordinator
 * @returns {void} Completes once the incompatible elevation profile is rejected.
 */ () => {
  const current = compileRoute(`route Synthetic\n${elevations.replace("100m", "110m").replace("80m", "90m")}`);
  assert.throws(/**
   * Attempt to render the current model against the earlier elevation datum.
   * @responsibility coordinator
   * @returns {string} Returns output only if the mismatch goes undetected.
   */ () => renderTopoSvg(current.model, profile.layout, rows), /elevations must match/);
});

test("detached node positions must match the physical projection", /**
 * Reject detached marker positions that contradict the corresponding route point.
 * @responsibility coordinator
 * @returns {void} Completes once split geometry cannot reach SVG.
 */ () => {
  const layout = JSON.parse(JSON.stringify(oldDocument.layout));
  layout.nodes[0].x++;
  assert.throws(/**
   * Submit a stale detached node position.
   * @responsibility coordinator
   * @returns {string} Returns output only if the mismatch goes undetected.
   */ () => renderTopoSvg(oldDocument.model, layout), /coordinates or elevations disagree/);
});

const inventoryRoute = compileRoute('route Synthetic\nrappel R1 height=10m rope=unknown station=right note="Take care"\nhazard H1 type=siphon severity=critical note="Second pool"\npool P1 depth=unknown');
test("stable owner order and explicit uncertainty survive the inventory", /**
 * Check independent expected semantics before inspecting any localized diagram or text.
 * @responsibility coordinator
 * @returns {void} Completes after checking order, ownership, origin, unit and certainty.
 */ () => {
  const { model, layout } = inventoryRoute;
  const { facts } = computeTopoScene(model, layout).publication;
  const results = [];
  for (const item of facts) {
    if (["identity", "station", "type", "rope", "depth", "boundary", "delta", "anchor_count"].includes(item.field)) {
      results.push([item.ownerId, item.elementIndex, item.field, item.value, item.origin, item.certainty, item.unit]);
    }
  }
  assert.deepEqual(results, [
    ["R1", 0, "identity", null, "identity", "recorded", null],
    ["R1", 0, "anchor_count", null, "omission", "omitted", "count"],
    ["R1", 0, "rope", "unknown", "declaration", "unknown", "m"],
    ["R1", 0, "station", "right", "declaration", "recorded", null],
    ["R1", 0, "delta", -10, "traversal", "derived", "m"],
    ["H1", 1, "identity", null, "identity", "recorded", null],
    ["H1", 1, "type", "siphon", "extension", "recorded", null],
    ["H1", 1, "boundary", 1, "traversal", "derived", null],
    ["P1", 2, "identity", null, "identity", "recorded", null],
    ["P1", 2, "depth", "unknown", "declaration", "unknown", "m"]
  ]);
});
test("a compact guide reports its unsupported facts with a keyed supplement", /**
 * Require a literal multiline extension, an omitted classic note and a missing anchor type to remain recoverable.
 * @responsibility coordinator
 * @returns {void} Completes after checking typed omissions and owner-keyed plain text.
 */ () => {
  const { model, layout } = structuredClone(inventoryRoute);
  model.elements[0].extensions.survey = "Upper line\nLower line";
  const { needsSupplement, supplement } = computeTopoScene(model, layout).publication;
  const keys = [];
  for (const fact of needsSupplement) keys.push(`${fact.ownerId}.${fact.field}`);
  assert.deepEqual([keys, supplement.includes('Additional field "survey": Upper line\nLower line'), supplement.includes("1. Rappel R1.")],
    [["R1.anchor", "R1.anchor_count", "R1.note", "R1.survey", "R1.direction", "R1.delta", "H1.boundary"], true, true]);
});
test("an annotation-only document preserves order and absence of a reached boundary", /**
 * Verify that notes and hazards do not acquire a fictional movement or owner.
 * @responsibility coordinator
 * @returns {void} Completes after checking both standalone annotations in source order.
 */ () => {
  const { model, layout } = compileRoute('route Synthetic\nnote text="First"\nhazard H1 type=siphon');
  const result = [];
  for (const fact of computeTopoScene(model, layout, rows).publication.facts) {
    if (fact.field === "boundary") result.push([fact.ownerId, fact.value]);
  }
  assert.deepEqual(result, [["N1", null], ["H1", null]]);
});
for (const options of modes) {
  test(`visible inventory carries distinct owners in ${JSON.stringify(options)}`, /**
   * Compare diagram content with independent expectations, excluding accessible metadata.
   * @responsibility coordinator
   * @returns {void} Completes after the ordered visible route matches the authored facts.
   */ () => {
    const { model, layout } = inventoryRoute;
    const visible = labels(documentFor(renderTopoSvg(model, layout, { ...options, legend: false }))).join(" ");
    // Continuous terrain paints the physical point first when the hazard shares its elevation.
    assert.match(visible, options.flow === "rows"
      ? /R1.*rope: unknown.*Station: right.*H1: siphon.*Second pool.*P1.*depth: unknown/i
      : /R1.*rope: unknown.*Station: right.*P1.*depth: unknown.*H1: siphon.*Second pool/i);
  });
}
test("plain text preserves ordered independent owner expectations", /**
 * Validate orientation, uncertainty and hazard kind without using any projected facts as the oracle.
 * @responsibility coordinator
 * @returns {void} Completes once the localized text retains all required values.
 */ () => {
  assert.match(describeRoute(inventoryRoute.model).text, /Rappel R1.*Declared rope: unknown.*Station: right[\s\S]*Hazard H1.*Type: siphon[\s\S]*Pool P1.*depth: unknown/);
});
test("adjacent HTML preserves ordered independent owner expectations", /**
 * Keep the visible alternate list useful without relying on the SVG description.
 * @responsibility coordinator
 * @returns {void} Completes after checking element titles and the corresponding literal fields.
 */ () => {
  assert.match(renderRouteText(inventoryRoute.model), /Rappel R1.*Station: right.*Hazard H1.*Type: siphon.*Pool P1.*depth: unknown/);
});

/**
 * Read visible facts within a physical owner or its corresponding row, disregarding badge spacing.
 * @responsibility computation
 * @param {Document} doc - Parsed standalone SVG from a controlled two-owner synthetic source.
 * @param {string} type - Expected owner kind in continuous layout.
 * @param {number} index - Expected owner ordinal in row layout.
 * @returns {string} Joined painted content only, or an empty string if the owner is missing.
 */
function ownerWords(doc, type, index) {
  for (const group of doc.getElementsByTagName("g")) {
    const css = group.getAttribute("class");
    if (css === `vrl-node vrl-node-${type}` || css === "vrl-row" && group.getAttribute("data-elements") === String(index)) {
      return labels(group).join(" ").replace(/\s+/g, " ");
    }
  }
  return "";
}

for (const [language, flow, high, low, depth, omitted, unknown, category] of [
  ["en", "flow", "high", "low", "pool depth", "not recorded", "unknown", "pool type: swimmer"],
  ["es", "flujo", "alto", "bajo", "profundidad de poza", "sin registrar", "desconocido", "tipo de poza: de nado"]
]) {
  for (const view of modes) {
    for (const [token, note, level, value, expected] of [
      ["", "Check inlet", "high", high, omitted], ["", "Second inlet", "high", high, omitted],
      ["", "Check inlet", "low", low, omitted], [" depth=unknown", "Check inlet", "high", high, unknown],
      [" depth=0m", "Check inlet", "high", high, "0m"]
    ]) {
      const body = `pool P1 type=swimmer flow=${level} note="${note}"${token}\nwalk distance=5m flow=high`;
      test(`pool and walk keep separate visible water facts ${language}/${JSON.stringify(view)}/${note}/${level}/${expected}`, /**
       * Vary one owner value while holding the following walk and all other declarations constant.
       * @responsibility coordinator
       * @returns {void} Completes after validating both visible owner records outside metadata.
       */ () => {
        const doc = diagram(body, { ...view, language, legend: false });
        const pool = ownerWords(doc, "pool", 0);
        const walk = ownerWords(doc, "walk", 1);
        const missing = [];
        for (const fact of ["P1", `${depth}: ${expected}`, category, note, `${flow}: ${value}`]) if (!pool.includes(fact)) missing.push(fact);
        assert.deepEqual([missing, walk.includes(`${flow}: ${high}`), walk.includes(note)], [[], true, false]);
      });
    }
  }
  test(`ordered ${language} text distinguishes omitted pool depth from unknown`, /**
   * Require a separate human-readable missing-depth state in the attached fact list.
   * @responsibility coordinator
   * @returns {void} Completes after reading the independently localized values in route order.
   */ () => {
    const { model } = compileRoute('route Synthetic\npool P1 type=swimmer flow=high note="Check inlet"\npool P2 depth=unknown\nwalk distance=5m flow=high');
    const entries = describeRoute(model, { language }).entries;
    assert.deepEqual([entries[0].facts, entries[1].facts, entries[2].facts], language === "en"
      ? [["Measured pool depth: not recorded", "Flow: high", "Note: Check inlet", "Type: swimmer"], ["Measured pool depth: unknown"], ["Walking distance: 5m", "Flow: high"]]
      : [["Profundidad medida de poza: sin registrar", "Flujo: alto", "Nota: Check inlet", "Tipo: de nado"], ["Profundidad medida de poza: desconocido"], ["Distancia a pie: 5m", "Flujo: alto"]]);
  });
}
for (const kind of ["start", "exit", "hazard", "climb height=2m", "downclimb height=2m"]) {
  test(`${kind} keeps explicitly dry flow`, /**
   * Preserve dry conditions without assigning a measured zero or inventing a swim.
   * @responsibility coordinator
   * @returns {void} Completes after matching the independent dry-flow badge.
   */ () => {
    assert.match(labels(diagram(`${kind} flow=dry`, { legend: false })).join(" "), /flow:\s+dry/);
  });
}
