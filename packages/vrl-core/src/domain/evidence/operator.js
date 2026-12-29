import { choice, collection, instant, text, uniqueId } from "./fields.js";

const CATEGORIES = ["briefing", "procedure", "emergency"];

/**
 * Resolve exact hazard identifiers against the reviewed source. Repeated links within a document would miscount hazards.
 * @responsibility computation
 * @param {Array} ids - Explicit hazard IDs included in this controlled document's scope.
 * @param {Set} hazards - Declared hazard identities from the current compilation.
 * @returns {string[]} Frozen list of resolved identifiers.
 * @throws {RangeError} Duplicate, unknown or automatically generated hazard target.
 */
function linkedHazards(ids, hazards) {
  const linked = new Set();
  for (const id of collection(ids)) {
    if (!hazards.has(id)) throw new RangeError("Missing explicit operator hazard target.");
    linked.add(uniqueId(linked, id));
  }
  return Object.freeze([...linked]);
}

/**
 * Identify stale or missing controlled material without loading its contents.
 * @responsibility computation
 * @param {Object} item - One operator-held document reference.
 * @param {Object} assessment - Current reviewed route, evidence and instant.
 * @returns {string[]} Every applicable reason the reference needs attention.
 */
function referenceWarnings(item, assessment) {
  const warnings = [];
  if (item.locator === null) warnings.push("link missing");
  if (item.routeRevision !== assessment.routeRevision) warnings.push("route changed");
  if (item.evidenceRevision !== assessment.evidenceRevision) warnings.push("evidence changed, review linked hazards");
  if (instant(item.reviewBy, "operator reviewBy") <= instant(assessment.at, "at")) warnings.push("review overdue");
  return Object.freeze(warnings);
}

/**
 * Limit the operator supplement to controlled reference metadata. Other audiences never resolve or emit these records.
 * @responsibility computation
 * @param {Object} result - Reviewed compilation with source-level hazard IDs.
 * @param {Object} snapshot - Optional operator documents are a separate protected channel.
 * @param {Object} assessment - Immutable evidence and authenticated audience.
 * @returns {Object|null} Operator-only links and missing document categories, or null for other editions.
 * @throws {RangeError} Incompatible links or excessive total link count.
 */
export function operatorReview(result, snapshot, assessment) {
  if (assessment.audience !== "operator") return null;
  const hazards = new Set();
  for (const item of result.ast.elements) {
    if (item.type === "hazard" && item.id) hazards.add(item.id);
  }
  const missing = new Set(CATEGORIES);
  const used = new Set();
  const references = [];
  let count = 0;
  const documents = snapshot.operatorDocuments === undefined ? [] : collection(snapshot.operatorDocuments);
  for (const item of documents) {
    const category = choice(item.category, CATEGORIES, "operator document category");
    missing.delete(category);
    used.add(uniqueId(used, item.id));
    const hazardIds = linkedHazards(item.hazardIds, hazards);
    count += hazardIds.length;
    if (count > 1024) throw new RangeError("Too many operator hazard links.");
    references.push(Object.freeze({
      category, id: item.id, hazardIds,
      locator: item.locator === null ? null : text(item.locator, "operator locator"),
      revision: text(item.revision, "operator revision"),
      routeRevision: text(item.routeRevision, "operator route revision"),
      evidenceRevision: text(item.evidenceRevision, "operator evidence revision"),
      reviewBy: item.reviewBy, warnings: referenceWarnings(item, assessment)
    }));
  }
  return Object.freeze({ references: Object.freeze(references), missing: Object.freeze([...missing]) });
}
