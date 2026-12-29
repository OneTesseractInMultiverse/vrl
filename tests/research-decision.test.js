import test from "node:test";
import assert from "node:assert/strict";
import { readinessGaps } from "../scripts/research/readiness.mjs";

/**
 * Create an artificial complete evidence set strictly for testing the stopping rule.
 * @responsibility computation
 * @returns {Object} Test-only receipts for a single made-up configuration.
 */
function hypothetical() {
  const revision = "fictional";
  const mode = "example-text";
  const reports = {};
  for (const key of ["release","correctness","disclosure","independentCases","holdouts","accessibility","practitioners","delivery"]) {
    reports[key] = {mode,revision,passed:true,receipt:"artificial " + key};
  }
  return {mode,revision,reports,silentLosses:0,contradictions:0,inventions:0,materialMisreadings:0,missedFaults:0};
}
for (const key of ["silentLosses","contradictions","inventions","materialMisreadings","missedFaults"]) {
  test("one " + key + " result blocks a publication claim", /**
   * Refuse to offset a material failure by unrelated passing observations.
   * @responsibility coordinator
   * @returns {void} Completes if the reason is retained.
   */ () => {
    assert.deepEqual(readinessGaps("fictional","example-text",{...hypothetical(),[key]:1}),[key]);
  });
}
for (const [key,patch] of [
  ["practitioners",undefined], ["holdouts",{passed:false}], ["delivery",{receipt:""}],
  ["disclosure",{passed:false}], ["release",{revision:"previous"}], ["accessibility",{mode:"other"}]
]) {
  test("missing, mismatched or negative " + key + " evidence prevents review", /**
   * Exercise failed, stale, substituted and unexecuted studies separately.
   * @responsibility coordinator
   * @returns {void} Completes on the specific missing proof.
   */ () => {
    const record = hypothetical();
    record.reports[key] = patch ? {...record.reports[key],...patch} : undefined;
    assert.deepEqual(readinessGaps("fictional","example-text",record),[key]);
  });
}
test("one eligible text record gives no credit to print", /**
 * Keep publication evidence scoped to the tested channel.
 * @responsibility coordinator
 * @returns {void} Completes if the second mode is still blocked.
 */ () => {
  const record = hypothetical();
  assert.deepEqual([readinessGaps("fictional","example-text",record),readinessGaps("fictional","print",record)],[[],["scope"]]);
});
