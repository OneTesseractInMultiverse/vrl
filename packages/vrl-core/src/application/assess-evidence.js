import { bindEvidence, sourceIndex } from "../domain/evidence/binding.js";
import { collection, uniqueId } from "../domain/evidence/fields.js";
import { assessRecord } from "../domain/evidence/records.js";

/**
 * Coordinate revision binding, provenance resolution and ordered claim assessment on an adapter-supplied snapshot.
 * @responsibility coordinator
 * @param {Object} result - Successful compiler result retaining explicit syntax identifiers.
 * @param {Object} snapshot - Version 1 companion with sources and records.
 * @param {Object} context - Independently pinned route revision, instant, audience and activity.
 * @returns {Object} Frozen review data for this evaluation, independent of the original inputs.
 * @throws {TypeError|RangeError} Invalid fields and unresolved references stop assessment before delivery.
 */
export function assessRouteEvidence(result, snapshot, context) {
  const binding = bindEvidence(result, snapshot, context);
  const sources = sourceIndex(snapshot.sources);
  const records = [];
  const used = new Set();
  for (const raw of collection(snapshot.records)) {
    used.add(uniqueId(used, raw.id));
    records.push(assessRecord(raw, sources, binding));
  }
  return Object.freeze({ ...binding.identity, records: Object.freeze(records) });
}
