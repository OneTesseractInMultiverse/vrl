import { noticeDetail } from "./notice.js";
import { stationDetail } from "./station.js";
import { waterForecast, waterObservation } from "./water.js";
import { bindScope } from "./binding.js";
import { choice, instant, text } from "./fields.js";

/**
 * Dispatch the claim to its kind-specific rules before exposing any details.
 * @responsibility coordinator
 * @param {Object} record - Evidence claim from the adapter.
 * @param {Object} binding - Validated route and time context.
 * @param {Map} earlier - Prior assessed records available for historical references.
 * @param {Map} sources - Authority and correction source references.
 * @returns {Object} Kind-specific value with normalized assessment fields.
 */
function assessDetail(record, binding, earlier, sources) {
  const { detail, observedAt } = record;
  if (detail.kind === "notice") return noticeDetail(record, sources, binding);
  if (detail.kind === "hardware" || detail.kind === "condition") return stationDetail(record, earlier, binding.now);
  if (detail.kind === "water") return waterObservation(detail, observedAt, binding.now);
  if (detail.kind === "forecast") return waterForecast(detail, observedAt, binding.now);
  return { kind: choice(detail.kind, ["report"], "detail.kind") };
}

/**
 * Validate and snapshot a documentary statement without treating it as a verified physical claim.
 * @responsibility computation
 * @param {Object} record - Raw companion record with a validated unique ID.
 * @param {Map} sources - Source index local to the supplied evidence revision.
 * @param {Object} binding - Resolved route, explicit IDs and evaluation context.
 * @param {Map} earlier - Prior records keyed by explicit ID for inventory and report links.
 * @returns {Object} Detached record with provenance, uncertainty and observation time preserved.
 * @throws {RangeError} The referenced source is absent.
 */
export function assessRecord(record, sources, binding, earlier) {
  const source = sources.get(record.sourceId);
  if (!source) throw new RangeError("Missing source for evidence record: " + record.id);
  if (record.observedAt !== null) instant(record.observedAt, "observedAt");
  const scope = bindScope(record.scope, binding.targets);
  return Object.freeze({
    id: record.id, source, scope, wording: text(record.wording, "wording"),
    observedAt: record.observedAt,
    confidence: choice(record.confidence, ["reported", "observed", "inferred", "unknown"], "confidence"),
    conflict: choice(record.conflict, ["unreviewed", "disputed", "undisputed"], "conflict"),
    detail: Object.freeze(assessDetail(record, binding, earlier, sources))
  });
}
