import test from "node:test";
import assert from "node:assert/strict";
import { compileRoute } from "@subvertic/vrl-core";
import { orderedOptions, branchOptions, descentChoice } from "../scripts/research/itinerary.mjs";

const lip = { id: "O", from: "A", to: "P", options: ["R", "J"] };
const rope = { id: "R", kind: "rappel", owner: "O", from: "A", to: "P", drop: 4 };
const jump = { ...rope, id: "J", kind: "jump" };
const options = [rope, jump];
for (const [method, edges] of [
  ["ordered", orderedOptions(lip, [jump, rope])],
  ["branches", branchOptions(lip, [rope, jump, { ...rope, id:"Other", owner:"Y" }])]
]) for (const [choice, drop] of [["R", 4], ["J", 4], [null, null]]) {
  test(method + " includes only the selected descent " + choice, /**
   * Compare two representations with the same independent expected landing and total.
   * @responsibility coordinator
   * @returns {void} Completes after checking a single choice projection.
   */ () => {
    assert.deepEqual(descentChoice(lip, edges, choice ? [choice] : []),
      { obstacle: "O", alternatives: ["R rappel", "J jump"], movement: choice, drop });
  });
}
for (const [scenario, operation, message] of [
  ["dangling", orderedOptions.bind(null, lip, [rope]), "Dangling option"],
  ["duplicate", descentChoice.bind(null, lip, [rope, rope], []), "Invalid or duplicate ID"],
  ["two selected", descentChoice.bind(null, lip, options, ["R", "J"]), "Ambiguous choice"],
  ["unknown ID", descentChoice.bind(null, lip, options, ["Other"]), "Invalid selection"],
  ["unavailable", descentChoice.bind(null, lip, [rope, { ...jump, unavailable: true }], ["J"]), "Invalid selection"],
  ["different landing", descentChoice.bind(null, lip, [rope, { ...jump, to: "Elsewhere" }], []), "Different endpoints"],
  ["nonfinite", descentChoice.bind(null, lip, [rope, { ...jump, drop: NaN }], []), "Invalid drop"]
]) {
  test("choice rejects " + scenario, /**
   * Prove the candidate rejects one deliberately invalid relationship.
   * @responsibility coordinator
   * @returns {void} Completes when the expected domain failure is observed.
   */ () => {
    assert.throws(operation, { name:"RangeError", message });
  });
}
test("legacy linear movements remain sequential", /**
 * Exercise the public compiler as a control for accidental replacement of itinerary semantics.
 * @responsibility coordinator
 * @returns {void} Completes when both technical movements still count.
 */ () => {
  const { model } = compileRoute("route Control\nrappel R height=4m rope=8m\njump J height=4m");
  const drops = [];
  for (const segment of model.traversal.segments) if (segment.kind === "technical") drops.push(segment.verticalDeltaMeters);
  assert.deepEqual(drops, [-4, -4]);
});
