import { bindScope } from "./binding.js";
import { choice, instant, text } from "./fields.js";

/**
 * Validate and snapshot a documentary statement without treating it as a verified physical claim.
 * @responsibility computation
 * @param {Object} record - Raw companion record with a validated unique ID.
 * @param {Map} sources - Source index local to the supplied evidence revision.
 * @param {Object} binding - Resolved route, explicit IDs and evaluation context.
 * @returns {Object} Detached record with provenance, uncertainty and observation time preserved.
 * @throws {RangeError} The referenced source is absent.
 */
export function assessRecord(record, sources, binding) {
  const source = sources.get(record.sourceId);
  if (!source) throw new RangeError("Missing source for evidence record: " + record.id);
  if (record.observedAt !== null) instant(record.observedAt, "observedAt");
  const scope = bindScope(record.scope, binding.targets);
  return Object.freeze({
    id: record.id, source, scope, wording: text(record.wording, "wording"),
    observedAt: record.observedAt,
    confidence: choice(record.confidence, ["reported", "observed", "inferred", "unknown"], "confidence"),
    conflict: choice(record.conflict, ["unreviewed", "disputed", "undisputed"], "conflict"),
    detail: Object.freeze({ kind: choice(record.detail.kind, ["report"], "detail.kind") })
  });
}
