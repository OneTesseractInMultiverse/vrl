import test from "node:test";
import assert from "node:assert/strict";
import { assessRouteEvidence, compileRoute } from "@subvertic/vrl-core";

const route = "route Canyon\nwalk W1 distance=20m\npool P1 depth=unknown\nrappel R1 height=10m rope=unknown";
const result = compileRoute(route);
const context = { routeRevision: "r1", at: "2026-12-28T06:00:00Z", activity: "canyoning", audience: "public" };
const source = { id: "doc", issuer: "Club", locator: "https://example.org/record", revision: "2", retrievedAt: "2026-12-01T18:30:00+02:00", reuse: "Example" };
const record = {
  id: "one", sourceId: "doc", scope: { kind: "feature", id: "P1" }, wording: "Dry",
  observedAt: null, confidence: "reported", conflict: "disputed", detail: { kind: "report" }
};
const snapshot = { version: 1, routeRevision: "r1", evidenceRevision: "e1", sources: [source], records: [record] };

/**
 * Assemble an otherwise valid review with one field or input replaced for a single assertion.
 * @responsibility coordinator
 * @param {Object} [patch] - Companion fields to replace.
 * @param {Object} [options] - Explicit context changes.
 * @param {Object} [compiled] - Optional alternate compilation.
 * @returns {Object} Resolved evidence or the original failure.
 */
function assess(patch = {}, options = {}, compiled = result) {
  return assessRouteEvidence(compiled, { ...snapshot, ...patch }, { ...context, ...options });
}

test("two disputed reports remain separate and ordered", /**
 * Preserve each source statement without picking a winner or inventing an observation date.
 * @responsibility coordinator
 * @returns {void} Checks the paired statements.
 */ () => {
  const second = { ...record, id: "two", wording: "Wet", observedAt: context.at };
  const { records } = assess({ records: [record, second] });
  assert.deepEqual([records[0].wording, records[0].observedAt, records[1].wording, records[1].observedAt], ["Dry", null, "Wet", context.at]);
});

test("assessing provenance never mutates the source, model or geometry", /**
 * Compare the complete input graph before and after the public operation.
 * @responsibility coordinator
 * @returns {void} Checks preservation including nested input references.
 */ () => {
  const before = structuredClone({ result, context, snapshot });
  assess();
  assert.deepEqual({ result, context, snapshot }, before);
});

test("the same offline snapshot and local time yield the same assessment", /**
 * Repeat evaluation without acquisition or a wall clock.
 * @responsibility coordinator
 * @returns {void} Checks deterministic review data.
 */ () => {
  assert.deepEqual(assess(structuredClone(snapshot)), assess());
});

test("the frozen result owns its nested source and target data", /**
 * Mutate an adapter-owned source after binding and verify the original details survive.
 * @responsibility coordinator
 * @returns {void} Checks isolation of the review.
 */ () => {
  const copy = structuredClone(snapshot);
  const review = assess(copy);
  copy.sources[0].issuer = "Other";
  const first = review.records[0];
  assert.deepEqual([first.source.issuer, first.scope, Object.isFrozen(first.source), Object.isFrozen(review.records)], ["Club", record.scope, true, true]);
});

for (const scope of [{ kind: "route" }, { kind: "segment", from: "W1", to: "P1" }, { kind: "station", id: "R1" }]) {
  test("preserves explicit evidence scope " + scope.kind, /**
   * Verify resolution without translating IDs or creating route movements.
   * @responsibility coordinator
   * @returns {void} Checks the scope variant.
   */ () => {
    assert.deepEqual(assess({ records: [{ ...record, scope }] }).records[0].scope, scope);
  });
}

for (const [scenario, patch, options, compiled, error] of [
  ["invalid document", {}, {}, compileRoute("walk"), /successful compilation/],
  ["renamed explicit ID", {}, {}, compileRoute("route Canyon\npool Other"), /Missing explicit/],
  ["generated ID", {}, {}, compileRoute("route Canyon\npool"), /Missing explicit/],
  ["inserted pool", {}, {}, compileRoute("route Canyon\npool\npool"), /Missing explicit/],
  ["missing source", { sources: [] }, {}, result, /Missing source/],
  ["repeated source", { sources: [source, source] }, {}, result, /Duplicate/],
  ["repeated record", { records: [record, record] }, {}, result, /Duplicate/],
  ["missing version", { version: 0 }, {}, result, /mismatch/],
  ["stale route", {}, { routeRevision: "r2" }, result, /mismatch/],
  ["missing collection", { records: null }, {}, result, /1024/],
  ["oversized collection", { sources: Array(1025).fill(source) }, {}, result, /1024/],
  ["missing offset", {}, { at: "2026-01-02T00:00:00" }, result, /offset/],
  ["bad month", {}, { at: "2026-13-02T00:00:00Z" }, result, /calendar/],
  ["bad day", {}, { at: "2026-02-29T00:00:00Z" }, result, /calendar/],
  ["missing revision", { evidenceRevision: undefined }, {}, result, /field/],
  ["empty revision", { evidenceRevision: " " }, {}, result, /field/],
  ["long revision", { evidenceRevision: "a".repeat(4097) }, {}, result, /field/],
  ["multiline revision", { evidenceRevision: "a\nb" }, {}, result, /field/],
  ["unknown audience", {}, { audience: "all" }, result, /audience/],
  ["invalid station", { records: [{ ...record, scope: { kind: "station", id: "W1" } }] }, {}, result, /technical owner/],
  ["backwards segment", { records: [{ ...record, scope: { kind: "segment", from: "P1", to: "W1" } }] }, {}, result, /forward/]
]) {
  test("reject evidence with " + scenario, /**
   * Exercise a single publication precondition and retain the owning diagnostic.
   * @responsibility coordinator
   * @returns {void} Checks a specific binding failure.
   */ () => {
    assert.throws(assess.bind(null, patch, options, compiled), error);
  });
}
