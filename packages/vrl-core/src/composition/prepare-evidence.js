import { assessRouteEvidence } from "../application/assess-evidence.js";
import { editionPermitted, editionStamp } from "../domain/evidence/edition.js";
import { operatorReview } from "../domain/evidence/operator.js";
import { editionText } from "../adapters/evidence/edition-text.js";

/**
 * Apply the reviewed release policy before binding claims or rendering any text.
 * @responsibility coordinator
 * @param {Object} result - Successful, trusted compilation retaining the source.
 * @param {Object} snapshot - Evidence revision supplied by the application's input port.
 * @param {Object} context - Audience, evaluation time and publication facts.
 * @param {Object} policy - Independent disclosure decision for this exact source and evidence revision.
 * @returns {Object|null} Frozen plain-text supplement or null when the route must be withheld.
 * @throws {TypeError|RangeError} Invalid or mismatched inputs cannot produce an edition.
 */
export function prepareEvidenceEdition(result, snapshot, context, policy) {
  if (!editionPermitted(result, snapshot, context, policy)) return null;
  const assessment = assessRouteEvidence(result, snapshot, context);
  const stamp = editionStamp(context);
  const operator = operatorReview(result, snapshot, assessment);
  return Object.freeze({
    routeRevision: assessment.routeRevision, evidenceRevision: assessment.evidenceRevision,
    ...stamp, operator, exportedAt: context.at, text: editionText(assessment, stamp, operator)
  });
}
