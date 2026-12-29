import test from "node:test";
import assert from "node:assert/strict";
import { assessRouteEvidence, compileRoute, prepareEvidenceEdition } from "@subvertic/vrl-core";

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

const water = { kind: "water", location: "Outlet", method: "staff", depthMeters: 0, reviewBy: "2026-12-30T00:00:00Z" };
const observation = { ...record, observedAt: "2026-12-27T12:00:00Z", detail: water };
const forecast = {
  kind: "forecast", location: "Upper basin", issuedAt: "2026-12-26T12:00:00Z",
  from: "2026-12-27T00:00:00Z", until: "2026-12-29T00:00:00Z"
};

/**
 * Resolve one typed observation or forecast with controlled time and source fields.
 * @responsibility coordinator
 * @param {Object} detail - Kind-specific fields for the claim.
 * @param {Object} [changes] - Overrides for owner, confidence or observation time.
 * @param {Object} [options] - Context fields including evaluation instant.
 * @returns {Object} Assessed detail for the sole claim.
 */
function evaluate(detail, changes = {}, options = {}) {
  return assess({ records: [{ ...record, detail, ...changes }] }, options).records[0].detail;
}

test("depth is scoped to each point, including zero meters and disputed observations", /**
 * Confirm both claims survive without altering route geometry or the original pool measurement.
 * @responsibility coordinator
 * @returns {void} Checks the paired depths and static claim.
 */ () => {
  const second = { ...observation, id: "inlet", detail: { ...water, depthMeters: 1.5, location: "Inlet" } };
  const { records } = assess({ records: [observation, second] });
  assert.deepEqual([records[0].detail.depthMeters, records[1].detail.depthMeters, records[1].detail.location, result.model.elements[1].attributes.depth], [0, 1.5, "Inlet", "unknown"]);
});

test("dry can be reported without asserting a depth", /**
 * Keep the qualitative flow distinct from measured zero.
 * @responsibility coordinator
 * @returns {void} Checks absence rather than a numeric fallback.
 */ () => {
  const { depthMeters, ...point } = water;
  assert.deepEqual(evaluate({ ...point, flow: "dry" }), { ...point, flow: "dry", status: "unchecked" });
});

test("an explicitly unknown observed depth stays unknown", /**
 * Retain an explicit statement of uncertainty.
 * @responsibility coordinator
 * @returns {void} Checks the sentinel.
 */ () => {
  assert.equal(evaluate({ ...water, depthMeters: "unknown" }).depthMeters, "unknown");
});

for (const [meaning, detail, fields, at, status] of [
  ["dated observation", water, observation, context.at, "within-review-period"],
  ["stale at review deadline", water, observation, water.reviewBy, "stale"],
  ["future observation", water, observation, forecast.from, "future"],
  ["forecast before issue", forecast, {}, "2026-01-01T00:00:00Z", "future"],
  ["forecast before start", forecast, {}, forecast.issuedAt, "future"],
  ["forecast starts", forecast, {}, forecast.from, "applicable"],
  ["forecast ends", forecast, {}, forecast.until, "expired"]
]) {
  test("water status for " + meaning, /**
   * Verify the supplied temporal boundary without consulting a clock.
   * @responsibility coordinator
   * @returns {void} Checks one time-dependent result.
   */ () => {
    assert.equal(evaluate(detail, fields, { at }).status, status);
  });
}

for (const [scenario, detail, fields, failure] of [
  ["empty observation", { kind: "water", reviewBy: water.reviewBy, method: "staff", location: "Inlet" }, {}, /Missing water/],
  ["negative depth", { ...water, depthMeters: -1 }, {}, /observed depth/],
  ["nonfinite depth", { ...water, depthMeters: Infinity }, {}, /observed depth/],
  ["deadline before observation", water, { observedAt: water.reviewBy }, /deadline/],
  ["empty forecast", { ...forecast, from: forecast.until }, {}, /period/],
  ["late issue date", { ...forecast, issuedAt: forecast.until }, {}, /chronology/],
  ["observation date on forecast", forecast, { observedAt: context.at }, /chronology/]
]) {
  test("reject " + scenario, /**
   * Separate invalid times and magnitudes from explicit uncertainty.
   * @responsibility coordinator
   * @returns {void} Verifies the owning failure.
   */ () => {
    assert.throws(evaluate.bind(null, detail, fields), failure);
  });
}

const station = { kind: "station", id: "R1" };
const hardware = { kind: "hardware", type: "bolt", count: 2, installedYear: null, replaces: null };
const inventory = { ...record, scope: station, detail: hardware, wording: "Reported pair of bolts" };
const condition = { kind: "condition", componentId: "one", reviewBy: water.reviewBy };
const report = { ...inventory, id: "check", observedAt: context.at, detail: condition, wording: "Inconsistent reports" };

test("a replacement leaves the original installation record intact", /**
 * Verify explicit replacement links between physical entries.
 * @responsibility coordinator
 * @returns {void} Checks the ordered inventory history.
 */ () => {
  const next = { ...hardware, replaces: "one", installedYear: 2025 };
  const { records } = assess({ records: [inventory, { ...inventory, id: "two", detail: next }] });
  assert.deepEqual([records[0].detail, records[1].detail], [hardware, next]);
});

test("two disputed condition reports do not increase the installed count", /**
 * Preserve separate assessments on the same component.
 * @responsibility coordinator
 * @returns {void} Verifies the count and links to the single installation.
 */ () => {
  const second = { ...report, id: "other", wording: "Different condition" };
  const { records } = assess({ records: [inventory, report, second] });
  assert.deepEqual([records[0].detail.count, records[1].detail.componentId, records[2].detail.componentId], [2, "one", "one"]);
});

test("natural station conditions can be reported without inventing components", /**
 * Exercise a whole-station observation with no hardware.
 * @responsibility coordinator
 * @returns {void} Verifies absence of an implied component.
 */ () => {
  assert.equal(evaluate({ ...condition, componentId: null }, { scope: station }).componentId, null);
});

const twoStations = compileRoute(route + "\nrappel R2 height=12m rope=unknown");
for (const [scenario, records, error] of [
  ["missing station", [{ ...inventory, scope: { kind: "station", id: "missing" } }], /Missing explicit/],
  ["wrong scope", [{ ...record, detail: hardware }], /station scope/],
  ["fractional count", [{ ...inventory, detail: { ...hardware, count: 1.1 } }], /count/],
  ["zero count", [{ ...inventory, detail: { ...hardware, count: 0 } }], /count/],
  ["year as text", [{ ...inventory, detail: { ...hardware, installedYear: "1999" } }], /year/],
  ["year zero", [{ ...inventory, detail: { ...hardware, installedYear: 0 } }], /year/],
  ["five-digit year", [{ ...inventory, detail: { ...hardware, installedYear: 10000 } }], /year/],
  ["missing hardware", [report], /prior hardware/],
  ["misidentified note", [record, report], /prior hardware/],
  ["cross-station report", [inventory, { ...report, scope: { ...station, id: "R2" } }], /prior hardware/]
]) {
  test("invalid hardware association with " + scenario, /**
   * Reject a malformed entry or an unsupported historical link.
   * @responsibility coordinator
   * @returns {void} Asserts the specific cause.
   */ () => {
    assert.throws(assess.bind(null, { records }, {}, twoStations), error);
  });
}

const notice = {
  kind: "notice", jurisdiction: "Example park", contact: "Ranger desk", activity: "canyoning",
  audience: "all", force: "mandatory", measure: "permit", condition: "Permit required",
  exceptions: null, checkedAt: observation.observedAt, reviewBy: water.reviewBy,
  from: "2026-12-01T00:00:00+01:00", until: "2027-01-01T00:00:00+01:00"
};
const order = { ...record, wording: "Permiso de acceso", scope: { kind: "phase", phase: "approach" }, detail: notice };

test("an approach permit leaves separate exit concerns unresolved", /**
 * Compare two fictional cases inspired by independent approach and exit notices.
 * @responsibility coordinator
 * @returns {void} Checks that a restriction remains associated with its own scope.
 */ () => {
  const exit = { ...order, id: "exit", scope: { kind: "unknown" }, detail: { ...notice, measure: "closure" } };
  const { records } = assess({ records: [order, exit] });
  assert.deepEqual([records[0].scope, records[1].detail.scopeMatch], [order.scope, "unresolved"]);
});

test("an advisory and a mandatory named-route exception stay separate", /**
 * Retain two independent authorities' statements without converting a recommendation to an obligation.
 * @responsibility coordinator
 * @returns {void} Verifies original force, exception and activity.
 */ () => {
  const rule = { ...notice, measure: "limit", exceptions: "Upper fork" };
  const suggestion = { ...order, id: "advice", detail: { ...rule, force: "advisory" } };
  const { records } = assess({ records: [{ ...order, detail: rule }, suggestion] });
  assert.deepEqual([records[0].detail.force, records[0].detail.exceptions, records[1].detail.force], ["mandatory", "Upper fork", "advisory"]);
});

test("a named bypass remains distinct from the main segment", /**
 * Check bounded association without adding a traversal edge.
 * @responsibility coordinator
 * @returns {void} Checks the bypass name and exact departure and return IDs.
 */ () => {
  const scope = { kind: "bypass", name: "Upper path", from: "W1", to: "R1" };
  assert.deepEqual(assess({ records: [{ ...order, scope }] }).records[0].scope, scope);
});

for (const [activity, audience, expected] of [
  ["canyoning", "all", "same-context"], ["canyoning", "public", "same-context"],
  ["canyoning", "operator", "other-context"], ["river tracing", "public", "other-context"]
]) {
  test("compare notice context for " + activity + " and " + audience, /**
   * Keep literal activity and audience constraints in force.
   * @responsibility coordinator
   * @returns {void} Verifies a single scope comparison.
   */ () => {
    assert.equal(evaluate({ ...notice, activity, audience }).scopeMatch, expected);
  });
}

for (const [locator, scenario] of [["file:///notes", "non-web"], ["https://user@example.org", "user"], ["https://:pass@example.org", "password"]]) {
  test("reject a " + scenario + " authority link", /**
   * Exercise the publication-source URL boundary.
   * @responsibility coordinator
   * @returns {void} Verifies the unsupported locator failure.
   */ () => {
    assert.throws(assess.bind(null, { sources: [{ ...source, locator }], records: [order] }), /authority URL/);
  });
}

test("a permit cannot bind a missing bypass endpoint", /**
 * Fail before presenting a purported rule for an unidentified route scope.
 * @responsibility coordinator
 * @returns {void} Checks the missing ID in the error.
 */ () => {
  const scope = { kind: "bypass", name: "Upper path", from: "W1", to: "Missing" };
  assert.throws(evaluate.bind(null, notice, { scope }), /Missing explicit evidence target: Missing/);
});

const update = { ...source, id: "update", revision: "3", retrievedAt: context.at };
const parkSources = [source, update];
const seasonal = {
  ...order, scope: { kind: "segment", from: "W1", to: "R1" }, wording: "Seasonal rule",
  detail: { ...notice, measure: "closure", from: "2026-05-15T00:00:00-06:00", until: "2026-10-01T00:00:00-06:00" }
};
const independent = {
  ...seasonal, id: "two", sourceId: "update", wording: "Separate recovery closure",
  detail: { ...notice, measure: "closure", until: null }
};

test("Jasper pattern keeps a second order after the seasonal restriction ends", /**
 * Evaluate two independent fictional records at a fixed December instant.
 * @responsibility coordinator
 * @returns {void} Checks both temporal states without inferring reopening.
 */ () => {
  const { records } = assess({ sources: parkSources, records: [seasonal, independent] });
  assert.deepEqual([records[0].detail.window, records[1].detail.window], ["expired", "applicable"]);
});

test("a suspension can coexist with an otherwise applicable permit window and low flow", /**
 * Preserve a weather suspension inspired by CapeNature independently of observations.
 * @responsibility coordinator
 * @returns {void} Ensures the suspension remains visible.
 */ () => {
  const suspension = { ...order, id: "storm", detail: { ...notice, measure: "suspension" } };
  const low = { ...observation, id: "low", detail: { ...water, flow: "low" } };
  const { records } = assess({ records: [order, low, suspension] });
  assert.deepEqual([records[0].detail.window, records[1].detail.flow, records[2].detail.measure], ["applicable", "low", "suspension"]);
});

test("river tracing windows in alternating years do not silently repeat", /**
 * Compare a dated Taiwanese park scheduling pattern with an intervening omitted year.
 * @responsibility coordinator
 * @returns {void} Checks expired and future windows in the gap year.
 */ () => {
  const records = [];
  for (const year of [2027, 2029]) records.push({
    ...order, id: String(year),
    detail: { ...notice, activity: "river tracing", from: year + "-07-01T00:00:00+08:00", until: year + "-11-01T00:00:00+08:00" }
  });
  const evaluated = assess({ records }, { at: "2028-08-01T12:00:00+08:00", activity: "river tracing" });
  assert.deepEqual([evaluated.records[0].detail.window, evaluated.records[1].detail.window], ["expired", "future"]);
});

for (const [moment, expected] of [["2026-09-30T23:59:59-06:00", "applicable"], ["2026-10-01T06:00:00Z", "expired"]]) {
  test("local midnight boundary at " + moment, /**
   * Use offsets supplied by the authority instead of the machine locale.
   * @responsibility coordinator
   * @returns {void} Verifies an exact half-open temporal boundary.
   */ () => {
    assert.equal(evaluate(seasonal.detail, {}, { at: moment }).window, expected);
  });
}

test("missing local authority offset fails deterministically", /**
 * Reject an ambiguous local wall-clock timestamp.
 * @responsibility coordinator
 * @returns {void} Checks the required zone error.
 */ () => {
  assert.throws(evaluate.bind(null, { ...notice, from: "2026-12-01T00:00:00" }), /offset/);
});

test("an open-ended notice can still be future dated", /**
 * Preserve pending effect without assuming an end date.
 * @responsibility coordinator
 * @returns {void} Checks the pending state.
 */ () => {
  assert.equal(evaluate(independent.detail, {}, { at: "2025-01-01T00:00:00Z" }).window, "future");
});

test("an expired review does not erase a disputed indefinite closure", /**
 * Keep freshness independent from a reported interval and conflict status.
 * @responsibility coordinator
 * @returns {void} Checks all three dimensions for one record.
 */ () => {
  const { records } = assess({ sources: parkSources, records: [independent] }, { at: water.reviewBy });
  assert.deepEqual([records[0].detail.window, records[0].detail.freshness, records[0].conflict], ["applicable", "stale", "disputed"]);
});

test("unknown verification date stays unchecked", /**
 * Distinguish missing verification from an expired interval.
 * @responsibility coordinator
 * @returns {void} Checks the explicit state.
 */ () => {
  assert.equal(evaluate({ ...notice, checkedAt: null }).freshness, "unchecked");
});

for (const [reason, at, expected] of [
  ["withdrawn", context.at, "withdrawn"], ["superseded", context.at, "superseded"],
  ["withdrawn", "2026-12-29T06:00:00Z", "applicable"]
]) {
  test("a correction only changes its own record when " + reason + " at " + at, /**
   * Bind the revised source without replacing an unrelated restriction.
   * @responsibility coordinator
   * @returns {void} Checks the affected notice and the unaffected one.
   */ () => {
    const first = { ...order, detail: { ...notice, correction: { reason, at, sourceId: "update" } } };
    const { records } = assess({ sources: parkSources, records: [first, independent] });
    assert.deepEqual([records[0].detail.window, records[0].detail.correction.source.revision, records[1].detail.window], [expected, "3", "applicable"]);
  });
}

test("reject a withdrawal with missing provenance", /**
 * Corrections require an identified source.
 * @responsibility coordinator
 * @returns {void} Verifies the binding failure.
 */ () => {
  const correction = { reason: "withdrawn", at: context.at, sourceId: "missing" };
  assert.throws(evaluate.bind(null, { ...notice, correction }), /correction source/);
});

test("an empty collection contains no synthesized permission", /**
 * Preserve the absence of evidence as such.
 * @responsibility coordinator
 * @returns {void} Verifies the entire empty assessment.
 */ () => {
  assert.deepEqual(assess({ records: [] }), { ...context, evidenceRevision: "e1", records: [] });
});

const publication = { publisher: "Example club", contact: "Ranger office", reviewedAt: source.retrievedAt, reviewBy: water.reviewBy };
const reviewed = { visibility: "public", approvedSource: route, routeRevision: "r1", evidenceRevision: "e1" };

/**
 * Supply independently versioned example records and a separate review policy.
 * @responsibility coordinator
 * @param {Object} [patch] - Snapshot overrides, preserving the source edition by default.
 * @param {Object} [metadata] - Export context overrides for the test.
 * @param {Object} [policy] - Reviewed scope or deliberately incompatible policy.
 * @returns {Object|null} Public edition result or null when withheld.
 */
function publish(patch = {}, metadata = {}, policy = reviewed) {
  return prepareEvidenceEdition(result, { ...snapshot, ...patch }, { ...context, ...publication, ...metadata }, policy);
}

test("an offline supplement preserves revisions, full citations and uncertainty", /**
 * Print a fixed example with an explicit observation gap and conflict.
 * @responsibility coordinator
 * @returns {void} Checks all visible lines against an independently specified example.
 */ () => {
  assert.equal(publish().text, [
    "Example club · canyoning · public edition",
    "Route revision: r1 · evidence revision: e1",
    "Reviewed: 2026-12-01T18:30:00+02:00 · exported: 2026-12-28T06:00:00Z · review by: 2026-12-30T00:00:00Z",
    "Edition review: within-review-period · corrections: Ranger office",
    "Offline snapshot. Check sources and individual review dates. No permission or safety conclusion.",
    "",
    "one · feature P1 · Dry",
    "Observed: unknown · reported · disputed",
    "Source: Club · https://example.org/record · revision 2 · retrieved 2026-12-01T18:30:00+02:00 · Example"
  ].join("\n"));
});

test("an older copy remains stable after a new notice and a failed refresh", /**
 * Reopen a previous snapshot using the same assessment inputs after generating another edition.
 * @responsibility coordinator
 * @returns {void} Checks the original text and frozen metadata.
 */ () => {
  const first = publish();
  publish({ evidenceRevision: "e2", records: [order] }, {}, { ...reviewed, evidenceRevision: "e2" });
  publish({}, { refreshFailed: true });
  assert.deepEqual(publish(), first);
});

for (const [scenario, records, metadata, expected] of [
  ["unverified edition", [record], { reviewedAt: null }, /Reviewed: unknown.*\nEdition review: unchecked/],
  ["stale edition", [record], { at: publication.reviewBy }, /Edition review: stale/],
  ["failed refresh", [], { refreshFailed: true }, /Refresh failed/],
  ["empty snapshot", [], {}, /Access unchecked/],
  ["phase notice", [order], {}, /phase approach · Permiso de acceso/],
  ["bypass", [{ ...order, scope: { kind: "bypass", name: "Trail", from: "W1", to: "R1" } }], {}, /bypass Trail from W1 to R1/],
  ["segment", [seasonal], {}, /segment W1 to R1/],
  ["notice expiry", [seasonal], {}, /Window: expired/],
  ["notice exception", [{ ...independent, detail: { ...independent.detail, exceptions: "Upper creek", checkedAt: null } }], {}, /Upper creek.*\n.*no end supplied\nVerified: unknown/],
  ["corrected notice", [{ ...order, detail: { ...notice, correction: { reason: "superseded", at: context.at, sourceId: "update" } } }], {}, /Correction: superseded.*revision 3/],
  ["forecast", [{ ...record, detail: forecast }], {}, /Forecast for Upper basin issued/],
  ["dated measured observation", [observation], {}, /Observed: 2026-12-27.*\nWater at Outlet.*\nDepth: 0 m/],
  ["dry report", [{ ...record, detail: { kind: "water", reviewBy: water.reviewBy, method: "visual", location: "Outlet", flow: "dry" } }], {}, /Flow: dry/],
  ["unknown depth", [{ ...record, detail: { ...water, depthMeters: "unknown" } }], {}, /Depth: unknown/],
  ["dated condition", [inventory, report], {}, /Condition of one · review by/],
  ["natural station", [{ ...report, detail: { ...condition, componentId: null } }], {}, /Condition of whole station/],
  ["hardware", [inventory], {}, /station R1.*\n.*\nHardware: bolt × 2 · installation year unknown/],
  ["replacement", [inventory, { ...inventory, id: "second", detail: { ...hardware, installedYear: 2024, replaces: "one" } }], {}, /year 2024 · replaces one/],
  ["unresolved location", [{ ...record, scope: { kind: "unknown" } }], {}, /one · unknown · Dry/]
]) {
  test("plain text includes " + scenario, /**
   * Inspect the visible plain text used by accessible, mobile and paper views.
   * @responsibility coordinator
   * @returns {void} Checks one independent published fact.
   */ () => {
    assert.match(publish({ sources: parkSources, records }, metadata).text, expected);
  });
}

for (const [scenario, policy, metadata, reason] of [
  ["source changed", { ...reviewed, approvedSource: "route Different" }, {}, /differs/],
  ["missing source review", { ...reviewed, approvedSource: undefined }, {}, /differs/],
  ["route revision changed", { ...reviewed, routeRevision: "other" }, {}, /differs/],
  ["evidence revision changed", { ...reviewed, evidenceRevision: "other" }, {}, /differs/],
  ["missing timestamp", reviewed, { reviewedAt: undefined }, /observedAt/],
  ["invalid refresh state", reviewed, { refreshFailed: "no" }, /refreshFailed/]
]) {
  test("refuse an export with " + scenario, /**
   * Detect mismatched edition data before emitting the supplement.
   * @responsibility coordinator
   * @returns {void} Checks the expected failure.
   */ () => {
    assert.throws(publish.bind(null, {}, metadata, policy), reason);
  });
}

for (const visibility of ["withheld", "restricted"]) {
  test("public export is suppressed for " + visibility + " source", /**
   * A withheld source must not reach a serializer.
   * @responsibility coordinator
   * @returns {void} Checks absence of any artifact.
   */ () => {
    assert.equal(publish({}, {}, { ...reviewed, visibility }), null);
  });
}

test("a private reader can receive a reviewed restricted edition", /**
 * Keep the intended audience visible in the authorized edition.
 * @responsibility coordinator
 * @returns {void} Checks the intended audience.
 */ () => {
  assert.match(publish({}, { audience: "private" }, { ...reviewed, visibility: "restricted" }).text, /private edition/);
});

const operatorSource = "route Operator\nhazard H1 type=siphon severity=high note=\"At inlet\"\nexit";
const operatorRoute = compileRoute(operatorSource);
const operatorDocuments = [];
for (const category of ["briefing", "procedure", "emergency"]) {
  operatorDocuments.push({
    id: "internal-" + category, category, locator: "vault/" + category, revision: "v3",
    routeRevision: "r1", evidenceRevision: "e1", reviewBy: water.reviewBy, hazardIds: ["H1"]
  });
}

/**
 * Exercise the operator channel with an independently reviewed source and controlled lookup references.
 * @responsibility coordinator
 * @param {Array|undefined} documents - Controlled reference metadata for the synthetic operator.
 * @param {string} [audience] - Authorized edition type.
 * @param {Object} [compiled] - Alternate route fixture for ownership checks.
 * @returns {Object} Edition carrying only authorized references.
 */
function operatorEdition(documents, audience = "operator", compiled = operatorRoute) {
  return prepareEvidenceEdition(compiled, { ...snapshot, records: [], operatorDocuments: documents },
    { ...context, ...publication, audience }, { ...reviewed, approvedSource: compiled.ast.source });
}

test("reviewed operator references retain the controlled revision and explicit hazard link", /**
 * Verify readable text from controlled metadata only.
 * @responsibility coordinator
 * @returns {void} Checks revision, location and link.
 */ () => {
  assert.match(operatorEdition(operatorDocuments).text, /briefing internal-briefing · v3 · vault\/briefing.*\nhazards: H1/);
});

for (const audience of ["public", "private"]) {
  test("controlled references remain absent in the " + audience + " edition", /**
   * Ensure the caller cannot expose the protected channel through a nonoperator audience.
   * @responsibility coordinator
   * @returns {void} Compares outputs with and without protected references.
   */ () => {
    assert.deepEqual(operatorEdition(operatorDocuments, audience), operatorEdition(undefined, audience));
  });
}

test("an operator edition without references names all missing categories", /**
 * Record missing references without asserting the presence of a plan.
 * @responsibility coordinator
 * @returns {void} Checks the missing list.
 */ () => {
  assert.deepEqual(operatorEdition(undefined).operator.missing, ["briefing", "procedure", "emergency"]);
});

for (const [scenario, changes, expected] of [
  ["missing controlled link", { locator: null }, /link missing/],
  ["new route", { routeRevision: "old" }, /route changed/],
  ["revised hazard evidence", { evidenceRevision: "old" }, /evidence changed, review linked hazards/],
  ["overdue plan", { reviewBy: context.at }, /review overdue/],
  ["route-wide plan", { hazardIds: [] }, /hazards: no linked IDs/]
]) {
  test("operator text flags " + scenario, /**
   * Retain the reason for re-review in the accessible result.
   * @responsibility coordinator
   * @returns {void} Checks one independent review flag.
   */ () => {
    assert.match(operatorEdition([{ ...operatorDocuments[2], ...changes }]).text, expected);
  });
}

test("operator references cannot include participant data", /**
 * Only reference fields survive projection.
 * @responsibility coordinator
 * @returns {void} Checks every emitted channel.
 */ () => {
  const item = { ...operatorDocuments[0], participants: ["Private name"], body: "Controlled plan" };
  assert.deepEqual(operatorEdition([item]), operatorEdition([operatorDocuments[0]]));
});

test("generated hazard identifiers cannot carry an operator briefing", /**
 * Prevent a new unnamed hazard from silently changing a control's target.
 * @responsibility coordinator
 * @returns {void} Checks the unresolved target error.
 */ () => {
  const compiled = compileRoute("route Operator\nhazard type=rockfall");
  assert.throws(operatorEdition.bind(null, operatorDocuments, "operator", compiled), /operator hazard target/);
});

test("operator documents have a bounded combined reference budget", /**
 * Exercise the aggregate cap across records with valid individual lists.
 * @responsibility coordinator
 * @returns {void} Checks the combined failure.
 */ () => {
  const compiled = compileRoute("route Operator\nhazard H1 type=rockfall\nhazard H2 type=siphon");
  const records = [];
  for (let i = 0; i < 513; i++) records.push({ ...operatorDocuments[0], id: "doc" + i, hazardIds: ["H1", "H2"] });
  assert.throws(operatorEdition.bind(null, records, "operator", compiled), /Too many operator/);
});

const sensitive = "Fictional-Private-123";
const hiddenSource = `route ${sensitive}\nmetadata region="${sensitive}"\npool ${sensitive} depth=2m\nswim S1 pool_ref=${sensitive}`;
const hiddenRoute = compileRoute(hiddenSource);
const hiddenSnapshot = {
  ...snapshot,
  sources: [{ ...source, locator: "https://example.org/" + sensitive }],
  records: [{ ...record, wording: sensitive, scope: { kind: "feature", id: sensitive } }]
};

/**
 * Apply a stricter channel decision to an otherwise authorized synthetic source.
 * @responsibility coordinator
 * @param {Object} channels - Additional reviewed disclosure rules.
 * @param {string} [audience] - Test user's explicitly assigned audience.
 * @returns {Object|null} Entire edition or nothing, without redacting away referenced targets.
 */
function sensitiveEdition(channels, audience = "public") {
  return prepareEvidenceEdition(hiddenRoute, hiddenSnapshot, { ...context, ...publication, audience },
    { ...reviewed, approvedSource: hiddenSource, channels });
}

for (const channel of ["diagram", "description", "identifiers", "json", "source", "links", "filename", "metadata", "attachments"]) {
  test("restricted " + channel + " prevents publication through any other channel", /**
   * Exercise the same fail-closed rule independently for each reviewed output path.
   * @responsibility coordinator
   * @returns {void} Checks complete suppression.
   */ () => {
    assert.equal(sensitiveEdition({ [channel]: "restricted" }), null);
  });
}

test("authorized private review preserves the sensitive source and linked pool identity", /**
 * Keep the original private route and named evidence available to an authorized reviewer.
 * @responsibility coordinator
 * @returns {void} Verifies the source and explicit identity after both requests.
 */ () => {
  const limits = { identifiers: "restricted", links: "restricted" };
  sensitiveEdition(limits);
  const edition = sensitiveEdition(limits, "private");
  assert.deepEqual([hiddenRoute.ast.source, hiddenRoute.model.elements[1].attributes.pool_ref, edition.text.includes(sensitive)], [hiddenSource, sensitive, true]);
});

test("a withheld attachment suppresses even a restricted edition", /**
 * A channel can reduce the route's allowed disclosure level.
 * @responsibility coordinator
 * @returns {void} Checks the stricter rule.
 */ () => {
  assert.equal(sensitiveEdition({ attachments: "withheld" }, "private"), null);
});

test("a hidden authority source prevents an indirect leak through its claim", /**
 * Removing the source alone would leave an unresolved statement.
 * @responsibility coordinator
 * @returns {void} Verifies all-or-nothing output.
 */ () => {
  assert.equal(publish({ sources: [{ ...source, visibility: "restricted" }] }), null);
});

test("a withheld hazard report cannot silently disappear from a published copy", /**
 * Hiding a key observation must block the entire artifact.
 * @responsibility coordinator
 * @returns {void} Checks that no incomplete publication survives.
 */ () => {
  assert.equal(publish({ records: [{ ...record, visibility: "withheld" }] }), null);
});

test("a public record remains eligible for a complete reviewed edition", /**
 * Explicit publication rules do not discard approved facts.
 * @responsibility coordinator
 * @returns {void} Checks that authorized and inherited decisions agree.
 */ () => {
  assert.deepEqual(publish({ records: [{ ...record, visibility: "public" }] }), publish());
});

test("changing a private source to remove a pool target requires a new review", /**
 * A caller cannot present a partially edited route under the original approval.
 * @responsibility coordinator
 * @returns {void} Verifies review-source correspondence.
 */ () => {
  const removed = compileRoute(`route Edited\nswim S1 pool_ref=${sensitive}`);
  const policy = { ...reviewed, approvedSource: hiddenSource };
  assert.throws(prepareEvidenceEdition.bind(null, removed, hiddenSnapshot, { ...context, ...publication }, policy), /differs/);
});

test("a public edition requires an explicit disclosure policy", /**
 * Reject omitted controls instead of enabling export by default.
 * @responsibility coordinator
 * @returns {void} Checks the fail-closed boundary.
 */ () => {
  assert.throws(prepareEvidenceEdition.bind(null, result, snapshot, { ...context, ...publication }), TypeError);
});

test("withheld route skips even an invalid untrusted attachment snapshot", /**
 * The first disclosure gate runs before resolving target identities or inspecting private claims.
 * @responsibility coordinator
 * @returns {void} Verifies early termination without detailed diagnostics.
 */ () => {
  assert.equal(prepareEvidenceEdition(result, null, context, { ...reviewed, visibility: "withheld" }), null);
});

for (const [scenario, channels] of [["scalar", false], ["null", null], ["array", []], ["misspelled channel", { identifers: "withheld" }]]) {
  test("invalid disclosure rule for " + scenario, /**
   * Reject malformed or unrecognized channel settings.
   * @responsibility coordinator
   * @returns {void} Checks the explicit configuration error.
   */ () => {
    assert.throws(sensitiveEdition.bind(null, channels), /disclosure channel/);
  });
}

test("a replacement bulletin at the same URL cannot rewrite an earlier citation", /**
 * Reassess one notice with a separate source revision while retaining prior evidence.
 * @responsibility coordinator
 * @returns {void} Verifies independent citations for one URL.
 */ () => {
  const first = assess({ records: [order] });
  const next = assess({ sources: [update], evidenceRevision: "e2", records: [{ ...order, sourceId: update.id }] });
  assert.deepEqual([first.evidenceRevision, first.records[0].source.revision, next.evidenceRevision, next.records[0].source.revision],
    ["e1", "2", "e2", "3"]);
});

test("an announced proposal cannot masquerade as an applicable notice", /**
 * Unsupported authority types require an explicit review decision outside the evaluator.
 * @responsibility coordinator
 * @returns {void} Checks the failure on unadopted classification text.
 */ () => {
  assert.throws(evaluate.bind(null, { ...notice, force: "proposal" }), /force/);
});
