import { choice, freshness, instant, text } from "./fields.js";

/**
 * Gate the entire edition on an independently reviewed source revision. Withheld material never reaches serialization.
 * @responsibility computation
 * @param {Object} result - Successful compiler result retaining original source.
 * @param {Object} snapshot - Requested evidence revision.
 * @param {Object} context - Requested route and reader.
 * @param {Object} policy - Disclosure decision for this exact input.
 * @returns {boolean} Whether the intended reader may receive the reviewed edition.
 * @throws {RangeError} A different route, source text or evidence revision requires fresh review.
 */
export function editionPermitted(result, snapshot, context, policy) {
  const visibility = choice(policy.visibility, ["withheld", "restricted", "public"], "visibility");
  if (visibility === "withheld" || (visibility === "restricted" && context.audience === "public")) return false;
  if (typeof policy.approvedSource !== "string" || policy.approvedSource !== result.ast.source ||
      policy.routeRevision !== context.routeRevision || policy.evidenceRevision !== snapshot.evidenceRevision) {
    throw new RangeError("Evidence edition differs from reviewed source or revision.");
  }
  return true;
}

/**
 * Compute the edition's freshness from explicit review and export instants. Individual items retain independent statuses.
 * @responsibility computation
 * @param {Object} context - Publisher, contact, review deadline, export time and optional failed refresh flag.
 * @returns {Object} Immutable publication facts for this export.
 * @throws {TypeError} Missing or malformed review metadata.
 */
export function editionStamp(context) {
  const { reviewedAt, reviewBy, refreshFailed = false } = context;
  const reviewStatus = freshness(reviewedAt, reviewBy, instant(context.at, "at"));
  if (typeof refreshFailed !== "boolean") throw new TypeError("Invalid refreshFailed flag.");
  return Object.freeze({
    publisher: text(context.publisher, "publisher"), contact: text(context.contact, "contact"),
    reviewedAt, reviewBy, reviewStatus, refreshFailed
  });
}
