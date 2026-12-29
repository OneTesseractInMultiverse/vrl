import assert from "node:assert/strict";
import test from "node:test";
import { compileRoute, reviewRoutePublication } from "@subvertic/vrl-core";

const sample = "route Test\nstart\nwalk distance=5m\nexit";

/**
 * Bind the synthetic reviewer decision to the exact source for an isolated test.
 * @responsibility computation
 * @param {string} source - Explicitly approved test fixture.
 * @param {object} changes - Deliberate changes to the decision under test.
 * @returns {object} Review inputs with no inferred acknowledgement.
 */
function approval(source, changes = {}) {
  return { revision: "edition-1", audience: "public", purpose: "complete", approvedSource: source, ...changes };
}

for (const [body, changes, expected] of [
  ["", {}, ["VRL_PUBLICATION_START", "VRL_PUBLICATION_EXIT", "VRL_PUBLICATION_EMPTY"]],
  ["start\nexit", {}, ["VRL_PUBLICATION_EMPTY"]],
  ["walk", {purpose:"fragment"}, []],
  ["start\nwalk phase=return\nwalk phase=approach\nexit", {}, ["VRL_PUBLICATION_PHASE_ORDER"]],
  ["start\nwalk phase=return\nwalk\nwalk phase=canyon\nexit", {purpose:"fragment"}, ["VRL_PUBLICATION_PHASE_ORDER"]],
  ["start\nwalk phase=approach\nwalk phase=canyon\nexit phase=return", {}, []],
  ["start\nswim\nexit", {approvedSource:sample}, ["VRL_PUBLICATION_REVISION"]],
  ["start\nrappel R1 height=unknown rope=unknown\nexit", {}, []],
  ["start\nrappel R1 height=10m rope=20m stages=10m+15m\nexit", {}, ["VRL_STAGE_TOTAL_MISMATCH"]],
  ["start\nrappel R1 height=10m rope=3m\nexit", {}, ["VRL_ROPE_SHORTER_THAN_HEIGHT"]],
  ["start\nwalk distance=-1m\nexit", {}, ["VRL_FIELD_MEASUREMENT_RANGE"]]
]) {
  test(`publication assessment ${JSON.stringify(body)}`, /**
   * Compare diagnostic codes in deterministic order, including failed compilation.
   * @responsibility coordinator
   * @returns {void} Fails on a missing or extra blocking issue.
   */ () => {
    const source = "route Test\n" + body;
    const decision = reviewRoutePublication(compileRoute(source), approval(source, changes));
    const codes = [];
    for (const issue of decision.issues) codes.push(issue.code);
    assert.deepEqual([decision.accepted, codes], [expected.length === 0, expected]);
  });
}
for (const change of [{revision:"   "}, {revision:null}, {audience:"unknown"}, {purpose:"partial"}]) {
  test("reject invalid review context " + JSON.stringify(change), /**
   * Exercise invalid explicit review inputs.
   * @responsibility coordinator
   * @returns {void} Fails if a malformed policy passes as an approval.
   */ () => {
    assert.throws(reviewRoutePublication.bind(null, compileRoute(sample), approval(sample, change)), TypeError);
  });
}
test("phase review identifies the later declaration on the exact owner", /**
 * Verify the public code carries evidence for correction by the route author.
 * @responsibility coordinator
 * @returns {void} Fails on a shifted owner or missing attribute span.
 */ () => {
  const source = "route Test\nwalk phase=return\nwalk W3 phase=canyon";
  const [issue] = reviewRoutePublication(compileRoute(source), approval(source, {purpose:"fragment"})).issues;
  assert.deepEqual([issue.owner, issue.span.start], ["W3", {line:3,column:15}]);
});
test("review is deterministic on a frozen source and preserves a successful draft", /**
 * Reuse one result to catch mutation and accidental dependence on execution time.
 * @responsibility coordinator
 * @returns {void} Fails if assessment rewrites draft data.
 */ () => {
  const result = compileRoute(sample);
  const before = structuredClone(result);
  const decision = reviewRoutePublication(result, approval(sample));
  assert.deepEqual([result, reviewRoutePublication(result, approval(sample))], [before, decision]);
});
