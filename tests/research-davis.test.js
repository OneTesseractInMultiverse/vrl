import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { compileRoute } from "@subvertic/vrl-core";

const inventory = JSON.parse(readFileSync(new URL("../docs/research/cases/davis-first-three.json", import.meta.url), "utf8"));
const lines = ['route "Provisional transcription"'];
let position = 0;
for (const fact of inventory.facts) {
  if (fact.predicate !== "rappel-description") continue;
  const note = JSON.stringify(fact.value.replaceAll("\n", " "));
  lines.push("rappel F" + ++position + " height=unknown rope=unknown note=" + note);
}
const candidate = lines.join("\n");
const compiled = compileRoute(candidate);

// Pinned answers from the inventory, independent of the code constructing the candidate.
const notes = ["R1 R 8' (or DCL)", "R2 L 15'", "R3 R 10' (or DCR)"];

/**
 * Detect a claim beyond the permitted provisional transcription after compilation.
 * @responsibility computation
 * @param {Object} result - Compilation of the transcription or a deliberate mutation.
 * @returns {string|null} First rejection reason, or null for the exact bounded transcription.
 */
function discrepancy(result) {
  if (!result.ok) return result.diagnostics[0].code;
  if (result.model.elements.length !== notes.length) return "itinerary changed";
  for (const [index, element] of result.model.elements.entries()) {
    if (element.type !== "rappel" || element.id !== "F" + (index + 1)) return "identity changed";
    if (element.attributes.height !== "unknown" || element.attributes.rope !== "unknown") return "invented measurement";
    if (Object.keys(element.attributes).length !== 2) return "unconfirmed detail";
    if (element.extensions.note !== notes[index]) return "changed label";
  }
  return null;
}

test("three provisional notes carry the ordered labels with only declared line flattening", /**
 * Compare the projection against pinned answers, with no assigned anchors or sides.
 * @responsibility coordinator
 * @returns {void} Completes for the exact scoped transcription only.
 */ () => {
  assert.equal(discrepancy(compiled), null);
});
test("each provisional height stays undetermined throughout traversal", /**
 * Exercise the semantic distinction between unknown movement and a zero delta.
 * @responsibility coordinator
 * @returns {void} Completes if every synthetic segment retains an unknown delta.
 */ () => {
  const deltas = [];
  for (const segment of compiled.model.traversal.segments) deltas.push(segment.verticalDeltaMeters);
  assert.deepEqual(deltas, [null,null,null]);
});
test("the three labels produce exactly six located warnings in compiler order", /**
 * Check diagnostic codes, severity and ownership for both measurements.
 * @responsibility coordinator
 * @returns {void} Completes when all warnings are accounted for.
 */ () => {
  const warnings = [];
  for (const { code, severity, location } of compiled.diagnostics) warnings.push([code,severity,location.line]);
  assert.deepEqual(warnings, [
    ["VRL_ROPE_LENGTH_UNKNOWN","warning",2], ["VRL_ROPE_LENGTH_UNKNOWN","warning",3], ["VRL_ROPE_LENGTH_UNKNOWN","warning",4],
    ["VRL_GEOMETRY_HEIGHT_UNKNOWN","warning",2], ["VRL_GEOMETRY_HEIGHT_UNKNOWN","warning",3], ["VRL_GEOMETRY_HEIGHT_UNKNOWN","warning",4]
  ]);
});
for (const [needle, change, reason] of [
  ["height=unknown","height=4m","invented measurement"],
  ["rope=unknown","rope=0m","VRL_FIELD_MEASUREMENT_RANGE"],
  ["F1 ","F1 anchor=bolts anchor_count=2 ","unconfirmed detail"],
  ["F2 ","F2 station=left ","unconfirmed detail"],
  ["DCL","assumed maneuver","changed label"],
  ["F2 ","X ","identity changed"],
  ["\nrappel F2", "\nwalk\nrappel F2","itinerary changed"]
]) {
  test("the Davis comparison detects " + change, /**
   * Reject both invalid measurements and syntactically valid invented claims.
   * @responsibility coordinator
   * @returns {void} Completes on the expected compiler or comparison signal.
   */ () => {
    assert.equal(discrepancy(compileRoute(candidate.replace(needle,change))), reason);
  });
}
