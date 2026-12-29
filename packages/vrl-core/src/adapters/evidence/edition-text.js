/**
 * Retain the human-readable citation even for a paper or disconnected reader.
 * @responsibility computation
 * @param {Object} source - Resolved source and original retrieval time.
 * @returns {string} Citation with source revision and declared usage conditions.
 */
function citation(source) {
  return `${source.issuer} · ${source.locator} · revision ${source.revision} · retrieved ${source.retrievedAt} · ${source.reuse}`;
}

/**
 * Preserve the target's identity without translating supplied IDs or inventing a geographic position.
 * @responsibility computation
 * @param {Object} scope - Validated documentary association.
 * @returns {string} Named target or unresolved area.
 */
function scopeText(scope) {
  switch (scope.kind) {
    case "segment": return `segment ${scope.from} to ${scope.to}`;
    case "bypass": return `bypass ${scope.name} from ${scope.from} to ${scope.to}`;
    case "feature":
    case "station": return `${scope.kind} ${scope.id}`;
    case "phase": return `phase ${scope.phase}`;
    default: return scope.kind;
  }
}

/**
 * Preserve every qualification of an authority statement including its limitations and later correction.
 * @responsibility computation
 * @param {Object} detail - An assessed notice with independent temporal, scope and review fields.
 * @returns {string[]} Ordered lines for a reader without a network connection.
 */
function noticeLines(detail) {
  const lines = [
    `${detail.force} ${detail.measure} · ${detail.jurisdiction} · ${detail.activity} · ${detail.audience} · ${detail.scopeMatch}`,
    `Condition: ${detail.condition} · exceptions: ${detail.exceptions ?? "unspecified"} · contact: ${detail.contact}`,
    `Window: ${detail.window} · from ${detail.from} until ${detail.until ?? "no end supplied"}`,
    `Verified: ${detail.checkedAt ?? "unknown"} · review by ${detail.reviewBy} · ${detail.freshness}`
  ];
  if (detail.correction) {
    const { reason, at, source } = detail.correction;
    lines.push(`Correction: ${reason} at ${at} · ${citation(source)}`);
  }
  return lines;
}

/**
 * Keep observed values and explicit uncertainty in the delivered text alongside the original wording.
 * @responsibility computation
 * @param {Object} detail - Validated, detached details for one claim.
 * @returns {string[]} Display lines, empty for plain statements already carried by their wording.
 */
function detailLines(detail) {
  switch (detail.kind) {
    case "water": {
      const lines = [`Water at ${detail.location} · method ${detail.method} · review by ${detail.reviewBy} · ${detail.status}`];
      if (detail.depthMeters !== undefined) lines.push("Depth: " + (detail.depthMeters === "unknown" ? "unknown" : detail.depthMeters + " m"));
      if (detail.flow) lines.push("Flow: " + detail.flow);
      return lines;
    }
    case "forecast": return [`Forecast for ${detail.location} issued ${detail.issuedAt} · from ${detail.from} until ${detail.until} · ${detail.status}`];
    case "hardware": return [`Hardware: ${detail.type} × ${detail.count} · installation year ${detail.installedYear ?? "unknown"} · replaces ${detail.replaces ?? "no recorded predecessor"}`];
    case "condition": return [`Condition of ${detail.componentId ?? "whole station"} · review by ${detail.reviewBy} · ${detail.status}`];
    case "notice": return noticeLines(detail);
    default: return [];
  }
}

/**
 * Expose reference keys, affected hazard IDs and unresolved operator reviews without copying controlled contents.
 * @responsibility computation
 * @param {Object} operator - Authorized references and outstanding categories.
 * @returns {string[]} Readable lines to accompany the operator's hazard list.
 */
function operatorLines(operator) {
  const lines = ["", "Operator references. Confirm current documents in the controlled system."];
  for (const category of operator.missing) lines.push("Missing reference: " + category);
  for (const item of operator.references) {
    lines.push(`${item.category} ${item.id} · ${item.revision} · ${item.locator ?? "missing"}`,
      `hazards: ${item.hazardIds.join(", ") || "no linked IDs"} · route ${item.routeRevision} · evidence ${item.evidenceRevision} · review by ${item.reviewBy}`);
    for (const warning of item.warnings) lines.push("Review: " + warning);
  }
  return lines;
}

/**
 * Build the complete plain-text evidence supplement. The host is responsible for escaping and pagination at its output boundary.
 * @responsibility coordinator
 * @param {Object} assessment - Evidence selected for this edition only.
 * @param {Object} stamp - Publication metadata and freshness.
 * @param {Object|null} operator - Authorized operator links only, absent in other editions.
 * @returns {string} Ordered UTF-8-compatible text with no markup or external resources.
 */
export function editionText(assessment, stamp, operator) {
  const lines = [
    `${stamp.publisher} · ${assessment.activity} · ${assessment.audience} edition`,
    `Route revision: ${assessment.routeRevision} · evidence revision: ${assessment.evidenceRevision}`,
    `Reviewed: ${stamp.reviewedAt ?? "unknown"} · exported: ${assessment.at} · review by: ${stamp.reviewBy}`,
    `Edition review: ${stamp.reviewStatus} · corrections: ${stamp.contact}`,
    "Offline snapshot. Check sources and individual review dates. No permission or safety conclusion."
  ];
  if (stamp.refreshFailed) lines.push("Refresh failed. Earlier snapshot retained.");
  if (!assessment.records.length) lines.push("No evidence in this edition. Access unchecked.");
  for (const row of assessment.records) {
    lines.push("", `${row.id} · ${scopeText(row.scope)} · ${row.wording}`,
      `Observed: ${row.observedAt ?? "unknown"} · ${row.confidence} · ${row.conflict}`,
      ...detailLines(row.detail), "Source: " + citation(row.source));
  }
  if (operator) lines.push(...operatorLines(operator));
  return lines.join("\n");
}
