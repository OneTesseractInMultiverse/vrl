import { freshness, text } from "./fields.js";

/**
 * Check a replacement or inspection link against a previously documented component at the same station.
 * @responsibility computation
 * @param {Map} earlier - Prior records by ID in this snapshot.
 * @param {string|null} id - Link to a physical inventory entry or explicit absence.
 * @param {string} station - Technical owner ID for the new statement.
 * @returns {string|null} Preserved reference. Null describes a station as a whole.
 * @throws {RangeError} Dangling, cross-station or non-inventory reference.
 */
function component(earlier, id, station) {
  if (id === null) return null;
  const old = earlier.get(id);
  if (!old || old.detail.kind !== "hardware" || old.scope.id !== station) {
    throw new RangeError("Expected a prior hardware record at this station.");
  }
  return id;
}

/**
 * Keep inventory history and reports on condition distinct. A replacement names the superseded component explicitly.
 * @responsibility computation
 * @param {Object} record - Station claim with original date and detail.
 * @param {Map} earlier - Already assessed statements in documentary order.
 * @param {number} now - Evaluation instant in milliseconds.
 * @returns {Object} A hardware entry or dated condition report with no serviceability inference.
 * @throws {RangeError} Incompatible scope, year or component count.
 */
export function stationDetail(record, earlier, now) {
  const { scope, detail } = record;
  if (scope.kind !== "station") throw new RangeError("Hardware and condition require station scope.");
  if (detail.kind === "condition") {
    return {
      kind: "condition", componentId: component(earlier, detail.componentId, scope.id),
      reviewBy: detail.reviewBy, status: freshness(record.observedAt, detail.reviewBy, now)
    };
  }
  const { count, installedYear, type } = detail;
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("Invalid hardware count.");
  if (installedYear !== null && (!Number.isInteger(installedYear) || installedYear < 1 || installedYear > 9999)) {
    throw new RangeError("Expected hardware installation year or null.");
  }
  return {
    kind: "hardware", type: text(type, "type"), count, installedYear,
    replaces: component(earlier, detail.replaces, scope.id)
  };
}
