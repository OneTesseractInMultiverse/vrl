import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { screenInventory } from "../scripts/research/acquisition.mjs";

const corpus = JSON.parse(readFileSync(new URL("../docs/research/cases/acquisition-2026-12.json", import.meta.url)));
const recorded = new Map();
for (const source of corpus.sources) recorded.set(source.id,source.sha256);

test("count distinct development fragments separately from blind reservations", /**
 * Test inventory integrity offline without claiming that live documents were retrieved.
 * @responsibility coordinator
 * @returns {void} Completes if all development fragments enter the pending review queue.
 */ () => {
  assert.deepEqual(screenInventory(corpus,recorded), { candidates:9, reserved:2, excluded:[] });
});
test("date-specific disagreement survives as two separate statements", /**
 * Verify the two notices cannot become one current access state.
 * @responsibility coordinator
 * @returns {void} Completes when both claims retain their own publication dates.
 */ () => {
  const reports = [];
  for (const fact of corpus.cases[1].facts) {
    for (const source of corpus.sources) if (source.id === fact.source) reports.push([source.publishedOn,fact.value]);
  }
  assert.deepEqual(reports,[["2018-09-25","Stopped"],["2018-09-28","Resumed"]]);
});
for (const [patch,reason] of [
  [{kind:"synthetic",subject:"Variant"},"derived"],
  [{derivedFrom:"D01",subject:"Another name"},"derived"],
  [{},"subject"],
  [{subject:"New",question:null},"incomplete"]
]) {
  test("a derivative or incomplete record cannot increase the count " + JSON.stringify(patch), /**
   * Reject a fictional, redundant or incomplete tenth case.
   * @responsibility coordinator
   * @returns {void} Completes with the explicit reason and unchanged denominator.
   */ () => {
    const extra = {...corpus.cases[0],id:"X",...patch};
    assert.deepEqual(screenInventory({...corpus,cases:[...corpus.cases,extra]},recorded),
      { candidates:9, reserved:2, excluded:[{id:"X",reason}] });
  });
}
for (const [name, reason] of [
  ["reuse","unassessed use"], ["changed digest","unverified revision"], ["unread revision","unverified revision"],
  ["estimate promoted to observed","unsupported observation"]
]) {
  test("exclude a case from review for " + name, /**
   * Require a source-level assessment and prevent promotion of an approximate length.
   * @responsibility coordinator
   * @returns {void} Completes if the affected case is explicitly excluded.
   */ () => {
    const draft = structuredClone(corpus);
    const revisions = new Map(recorded);
    if (name === "reuse") delete draft.sources[0].reuse;
    if (name === "changed digest") revisions.set("S1","0".repeat(64));
    if (name === "unread revision") revisions.delete("S1");
    if (name === "estimate promoted to observed") draft.cases[4].facts[0].evidenceClass = "observed";
    assert.deepEqual(screenInventory(draft,revisions).excluded,[{id:name.startsWith("estimate") ? "D05" : "D01",reason}]);
  });
}
test("a repeated reserved commitment cannot count as fresh evidence", /**
 * Check independence of reservations before any private source is accessed.
 * @responsibility coordinator
 * @returns {void} Completes if a duplicate reservation is rejected.
 */ () => {
  const duplicate = {...corpus.reserved[0],id:"R03"};
  assert.throws(screenInventory.bind(null,{...corpus,reserved:[...corpus.reserved,duplicate]},recorded),{name:"RangeError",message:"Invalid reservation"});
});
