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

import { rejoiningPath, pathTotals } from "../scripts/research/itinerary.mjs";

const spine = [
  { id:"Approach", from:"Trail", to:"A", distance:12, delta:0 },
  { id:"Drop", from:"A", to:"P", distance:4, delta:-4 },
  { id:"Swim", from:"P", to:"B", distance:8, delta:0 },
  { id:"Return", from:"B", to:"End", distance:2, delta:1 }
];
const bypass = { id:"Shelf", from:"A", to:"B", distance:23, delta:-4 };
for (const [name, option, selected, expected] of [
  ["main", bypass, undefined, { ids:["Approach","Drop","Swim","Return"], distance:26, delta:-3, warnings:[] }],
  ["selected", bypass, "Shelf", { ids:["Approach","Shelf","Return"], distance:37, delta:-3, warnings:[] }],
  ["unresolved", bypass, null, { ids:null, distance:null, delta:null, warnings:["Unresolved path"] }],
  ["partly measured", { ...bypass, delta:null }, "Shelf", { ids:["Approach","Shelf","Return"], distance:37, delta:null, warnings:["Shelf missing delta"] }]
]) {
  test("one forward bypass keeps selected ownership " + name, /**
   * Compare path ownership and independent totals against the synthetic route.
   * @responsibility coordinator
   * @returns {void} Finishes after validating the expected bypass outcome.
   */ () => {
    assert.deepEqual(pathTotals(rejoiningPath(spine, option, selected)), expected);
  });
}
for (const [name, path, branch, reason] of [
  ["isolated", spine, { ...bypass, from:"Other" }, "Invalid rejoin"],
  ["unknown endpoint", spine, { ...bypass, to:"Missing" }, "Invalid rejoin"],
  ["backwards", spine, { ...bypass, to:"Trail" }, "Invalid rejoin"],
  ["cycle", spine, { ...bypass, to:"A" }, "Invalid rejoin"],
  ["duplicate", spine, { ...bypass, id:"Drop" }, "Invalid or duplicate ID"],
  ["unreachable suffix", [spine[0], spine[2]], bypass, "Disconnected path"]
]) {
  test("bypass rejects " + name, /**
   * Exercise topology failures even when the default itinerary would skip the invalid branch.
   * @responsibility coordinator
   * @returns {void} Finishes when the specific invalid reference is rejected.
   */ () => {
    assert.throws(rejoiningPath.bind(null, path, branch), { name:"RangeError", message:reason });
  });
}

import { escapeRecord, escapeText } from "../scripts/research/itinerary.mjs";

const points = [
  { id:"Trail", kind:"junction", phase:"approach" }, { id:"P", kind:"junction", phase:"canyon" },
  { id:"W", kind:"terminal", notice:"N2" }, { id:"A", kind:"continuation" }
];
const account = { from:"Trail", source:"S1", status:"reported", text:"Unmapped spur" };
const terminal = { from:"P", to:"W", source:"S2", status:"documented" };
for (const [language, expected] of [
  ["en", ["Trail · Unverified report: Unmapped spur [S1]", "P · Escape to W [S2] · Notice N2"]],
  ["es", ["Trail · Informe sin verificar: Unmapped spur [S1]", "P · Escape a W [S2] · Aviso N2"]]
]) {
  test("two escape reports retain order and separate access evidence in " + language, /**
   * Exercise a reported approach junction and a documented canyon destination.
   * @responsibility coordinator
   * @returns {void} Completes after comparing the independent translation inventory.
   */ () => {
    assert.deepEqual(escapeText([escapeRecord(account, points), escapeRecord(terminal, points)], language), expected);
  });
}
test("a documented exit remains outside the ordinary itinerary", /**
 * Verify that attaching an exit does not add any movement to the chosen path.
 * @responsibility coordinator
 * @returns {void} Finishes when selected route totals stay unchanged.
 */ () => {
  const path = rejoiningPath(spine, bypass);
  assert.deepEqual(pathTotals({ ...path, escapes:[escapeRecord(terminal, points)] }),
    { ids:["Approach","Drop","Swim","Return"], distance:26, delta:-3, warnings:[] });
});
for (const [name, report, inventory, issue] of [
  ["absent destination", { ...terminal, to:"X" }, points, "Expected a terminal destination"],
  ["ambiguous destination", terminal, [...points, points[2]], "Invalid or duplicate ID"],
  ["cycle", { ...terminal, to:"Trail" }, points, "Expected a terminal destination"],
  ["row continuation", { ...terminal, from:"A" }, points, "Unknown junction"],
  ["missing evidence", { ...terminal, source:"" }, points, "Missing source"],
  ["asserted unverified destination", { ...account, to:"W" }, points, "Expected a literal report"]
]) {
  test("escape rejects " + name, /**
   * Detect false equivalence between source reports, visual labels and resolved exits.
   * @responsibility coordinator
   * @returns {void} Completes on the specified reject state.
   */ () => {
    assert.throws(escapeRecord.bind(null, report, inventory), { name:"RangeError", message:issue });
  });
}

import { slideMovement } from "../scripts/research/itinerary.mjs";

const slide = { id:"L", label:"Toboggan", from:"A", to:"P", length:{ unit:"m", value:9 }, height:null };
const features = [{ id:"A", kind:"lip" }, { id:"P", kind:"pool", depth:2 }];
test("an unmeasured slide does not acquire its path length, a jump height or a pool depth as its drop", /**
 * Compare independent observations against an explicit candidate with an unknown drop.
 * @responsibility coordinator
 * @returns {void} Completes when unknown and recorded quantities remain separate.
 */ () => {
  assert.deepEqual(slideMovement(slide, features),
    { id:"L", kind:"slide", label:"Toboggan", from:"A", to:"P", length:9, drop:null });
});
for (const [selection, expected] of [["J",4],["L",null]]) {
  test("a shared landing counts only selected option " + selection, /**
   * Project an optional slide and jump at one lip without duplicating physical motion.
   * @responsibility coordinator
   * @returns {void} Finishes when the selected option alone determines the measured drop.
   */ () => {
    const group = descentChoice(lip, [slideMovement(slide, features), jump], [selection]);
    assert.equal(group.drop, expected);
  });
}
for (const [name, change, reason] of [
  ["invalid unit", {length:{ unit:"ft", value:9 }}, "Invalid metric"],
  ["zero length", {length:{ unit:"m", value:0 }}, "Invalid metric"],
  ["wrong type", {to:"A"}, "Invalid slide endpoints"],
  ["dangling", {to:"Other"}, "Invalid slide endpoints"],
  ["inconsistent drop", {height:{ unit:"m", value:10 }}, "Drop exceeds path"]
]) {
  test("slide rejects " + name, /**
   * Verify the intended validation failure on one altered axis or reference.
   * @responsibility coordinator
   * @returns {void} Completes after checking the observed failure reason.
   */ () => {
    assert.throws(slideMovement.bind(null, { ...slide, ...change }, features), { name:"RangeError", message:reason });
  });
}
test("a prose slide never creates a second drop", /**
 * Compare the candidate to a supported linear jump with a literal note.
 * @responsibility coordinator
 * @returns {void} Completes when the only movement is the jump.
 */ () => {
  const result = compileRoute("route Control\njump J height=4m\nnote Optional slide L");
  assert.equal(result.model.traversal.segments.length, 1);
});

import { traverseMovements } from "../scripts/research/itinerary.mjs";

const accessPoints = [{ id:"T", kind:"trail" }, { id:"S1", kind:"station" }, { id:"S2", kind:"station" }];
const access = { id:"X", from:"T", to:"S1", length:{ unit:"m", value:12 }, change:null, exposure:"high" };
const between = { id:"Y", from:"S1", to:"S2", length:null, change:{ unit:"m", value:-1 }, direction:"east" };
test("access and station traverses keep independent measured axes", /**
 * Verify authored movement ownership including missing direction, distance or elevation change.
 * @responsibility coordinator
 * @returns {void} Completes on exact matching of the independently specified itinerary.
 */ () => {
  assert.deepEqual(traverseMovements([access, between], accessPoints), [
    { id:"X", kind:"traverse", from:"T", to:"S1", distance:12, delta:null, direction:null, exposure:"high" },
    { id:"Y", kind:"traverse", from:"S1", to:"S2", distance:null, delta:-1, direction:"east", exposure:null }
  ]);
});
for (const [name, change, message] of [
  ["duplicate movement", { ...access, id:"Other" }, "Duplicate movement"],
  ["unresolved", { ...between, to:"Elsewhere" }, "Invalid traverse endpoints"],
  ["unsupported units", { ...between, change:{ unit:"ft", value:2 } }, "Invalid metric"],
  ["impossible change", { ...between, length:{ unit:"m", value:0.5 } }, "Change exceeds path"]
]) {
  test("independent traverse rejects " + name, /**
   * Verify that distinct identifiers cannot mask duplicate, unresolved or inconsistent records.
   * @responsibility coordinator
   * @returns {void} Completes on the documented validation error.
   */ () => {
    assert.throws(traverseMovements.bind(null, [access, change], accessPoints), { name:"RangeError", message });
  });
}
test("the existing traverse attribute does not create a new movement or walk total", /**
 * Compare current normalized movement and totals with an equivalent control missing only the attribute.
 * @responsibility coordinator
 * @returns {void} Completes when the legacy metric remains attached to its rappel alone.
 */ () => {
  const source = "route Test\nrappel R height=4m rope=9m";
  const plain = compileRoute(source).model;
  const marked = compileRoute(source + " traverse=12m").model;
  assert.deepEqual([marked.elements[0].attributes.traverse.meters, marked.summary, marked.traversal],
    [12, plain.summary, plain.traversal]);
});

import { handLineFacts } from "../scripts/research/itinerary.mjs";

const approaches = traverseMovements([access, between], accessPoints);
const handLine = { edge:"X", station:"S1", kind:"reported", source:"D1", text:"Hand line reported" };
const dated = { edge:"Y", station:"S2", kind:"observed", source:"D2", text:"Hand line recorded", observedOn:"2026-06-01" };
const prose = { edge:"X", station:"S1", kind:"note", source:"D3", text:"Approach described" };
test("access facts retain independent report, observation and prose statuses", /**
 * Compare a three-record access inventory including absent dates with expected documentary evidence.
 * @responsibility coordinator
 * @returns {void} Finishes when no undated report acquires a date or a current state.
 */ () => {
  assert.deepEqual(handLineFacts([handLine, dated, prose], approaches, accessPoints),
    [{ ...handLine, observedOn:null }, dated, { ...prose, observedOn:null }]);
});
for (const [label, facts, message] of [
  ["missing station", [{ ...handLine, station:"S3" }], "Invalid attachment"],
  ["wrong station", [{ ...handLine, station:"S2" }], "Invalid attachment"],
  ["repeated", [handLine, handLine], "Repeated report"],
  ["absent date", [{ ...dated, observedOn:null }], "Invalid observation date"],
  ["impossible date", [{ ...dated, observedOn:"2026-02-30" }], "Invalid observation date"],
  ["unverified date", [{ ...handLine, observedOn:"2026-06-01" }], "Unexpected observation date"],
  ["missing source", [{ ...dated, source:"" }], "Incomplete access record"]
]) {
  test("hand-line evidence rejects " + label, /**
   * Exercise attachment, source and date errors independently.
   * @responsibility coordinator
   * @returns {void} Completes when the intended invalid record is rejected.
   */ () => {
    assert.throws(handLineFacts.bind(null, facts, approaches, accessPoints), { name:"RangeError", message });
  });
}
test("a literal access note cannot invent hardware, rope or additional movement", /**
 * Keep the legacy route summary and physical progression independent of documentary prose.
 * @responsibility coordinator
 * @returns {void} Completes when only the ordinary rappel contributes to the measurements.
 */ () => {
  const model = compileRoute("route Control\nnote Hand line at S1\nrappel R height=5m rope=8m").model;
  assert.deepEqual([model.summary.requiredRopeMeters, model.traversal.segments.length, model.elements[1].attributes.anchor],
    [8, 1, undefined]);
});

import { stationLabel, stationRecords } from "../scripts/research/itinerary.mjs";

const otherRope = { ...rope, id:"R2" };
const stationA = { id:"S1", obstacle:"O", movements:["R","R2"], support:"natural", position:"left", viewpoint:"downstream", literal:"L" };
const stationB = { id:"S2", obstacle:"O", movements:["R2"], support:"tree", position:null, viewpoint:null, literal:"Tree" };
for (const [language, labels] of [
  ["en", ["S1 · natural · left · looking downstream · L", "S2 · tree · unknown · unknown · Tree"]],
  ["es", ["S1 · natural · izquierda · mirando aguas abajo · L", "S2 · árbol · desconocido · desconocido · Tree"]]
]) {
  test("two stations and shared owners retain original side and literal wording in " + language, /**
   * Compare independent fields when one station is known only by its support.
   * @responsibility coordinator
   * @returns {void} Completes on exact labels for both stations.
   */ () => {
    const [a,b] = stationRecords([stationA,stationB], [rope,otherRope]);
    assert.deepEqual([stationLabel(a,language), stationLabel(b,language)], labels);
  });
}
test("flipped drawings cannot resolve a missing viewpoint or alter physical position", /**
 * Prevent geometry leakage into station meaning on an ambiguous historic side.
 * @responsibility coordinator
 * @returns {void} Completes when the same sourced record is reconstructed in both orientations.
 */ () => {
  const fact = { ...stationA, viewpoint:null };
  const results = [];
  for (const x of [-100,100]) results.push(stationRecords([{ ...fact, x }], [rope,otherRope])[0]);
  assert.deepEqual(results, [fact,fact]);
});
for (const [name, stations, owners, reason] of [
  ["duplicate operator ID", [stationA], [rope, rope], "Invalid or duplicate ID"],
  ["duplicate station ID", [stationB, stationB], [otherRope], "Invalid or duplicate ID"],
  ["missing movement", [stationA], [rope], "Invalid station owner"],
  ["other obstacle", [stationB], [{ ...otherRope, owner:"Other" }], "Invalid station owner"],
  ["ambiguous attachment", [{ ...stationB, movements:["R2","R2"] }], [otherRope], "Invalid station owner"]
]) {
  test("station identity rejects " + name, /**
   * Verify an ambiguous owner cannot silently acquire a station.
   * @responsibility coordinator
   * @returns {void} Completes on the specific identity failure.
   */ () => {
    assert.throws(stationRecords.bind(null, stations, owners), { name:"RangeError", message:reason });
  });
}

import { inspectGrade } from "../scripts/research/grades.mjs";

const frenchGrade = {
  issuer:"FFME", scheme:"canyonisme", edition:"2015-11-28",
  literal:" v2 a3 III ", conditions:"Ordinary seasonal flow",
  components:{ vertical:2, aquatic:3, commitment:"III" }
};
for (const [name, record, status] of [
  ["existing difficulty label", { literal:"easy" }, "unreviewed scheme or edition"],
  ["unknown system", { literal:"X  α / β", scheme:"Local", components:{ exposure:"α" } }, "unreviewed scheme or edition"],
  ["edition uncertain", { ...frenchGrade, edition:null }, "unreviewed scheme or edition"],
  ["spaced form", frenchGrade, "consistent spelling"],
  ["compact form", { ...frenchGrade, literal:"2.3.III" }, "consistent spelling"],
  ["open scale", { ...frenchGrade, literal:"8.1.VII", components:undefined }, "outside printed table"]
]) {
  test("preserve grade report without interpretation beyond " + name, /**
   * Compare the original spelling, details and status after a serialization boundary.
   * @responsibility coordinator
   * @returns {void} Completes if no evidence was rewritten.
   */ () => {
    const source = JSON.stringify(record);
    assert.deepEqual(inspectGrade(JSON.parse(source)), { record:JSON.parse(source), status });
  });
}
test("retain disagreement between editions independently of water observations", /**
 * Keep the two reports in order without assigning either to current conditions.
 * @responsibility coordinator
 * @returns {void} Completes when both exact literals are recoverable.
 */ () => {
  const reports = [frenchGrade,{ ...frenchGrade, literal:"2.1.III", edition:"undated", observation:"higher flow" }];
  const literals = [];
  for (const report of reports) literals.push(inspectGrade(report).record.literal);
  assert.deepEqual(literals, [" v2 a3 III ","2.1.III"]);
});
for (const [patch, reason] of [
  [{ literal:" " }, "Missing literal"],
  [{ literal:"v2 a0 III" }, "Unexpected grade spelling"],
  [{ literal:"v2 a3 IIII" }, "Unexpected grade spelling"],
  [{ literal:"a2 v3 III" }, "Unexpected grade spelling"],
  [{ components:{ vertical:2 } }, "Incomplete components"],
  [{ literal:"v3 a2 III" }, "Inconsistent components"],
  [{ literal:"v2 a3 VI" }, "Inconsistent components"]
]) {
  test("edition-specific grade challenge " + JSON.stringify(patch), /**
   * Reject a specific incompatible record within the supported profile.
   * @responsibility coordinator
   * @returns {void} Completes on the expected comparison failure.
   */ () => {
    assert.throws(inspectGrade.bind(null, { ...frenchGrade,...patch }), { name:"RangeError",message:reason });
  });
}
