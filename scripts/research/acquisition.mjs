/**
 * Screen candidate sources before an independent review. This cannot certify rights or interpret claims.
 * @responsibility computation
 * @param {Object} inventory - Dated acquisition register with separate blind commitments.
 * @param {Map} revisions - Freshly determined digest per source when rechecking a candidate.
 * @returns {Object} Distinct documentary subjects admitted to review and explicit exclusions.
 * @throws {RangeError} Ambiguous source, case or blind identity.
 */
export function screenInventory(inventory, revisions) {
  const sources = new Map();
  const ids = new Set();
  const commitments = new Set();
  const subjects = new Set();
  const excluded = [];
  for (const source of inventory.sources) {
    if (!source.id || sources.has(source.id)) throw new RangeError("Duplicate source");
    sources.set(source.id, source);
  }
  for (const {id,commitment} of inventory.reserved) {
    if (!id || ids.has(id) || !/^[a-f0-9]{64}$/.test(commitment) || commitments.has(commitment)) throw new RangeError("Invalid reservation");
    ids.add(id);
    commitments.add(commitment);
  }
  for (const candidate of inventory.cases) {
    if (!candidate.id || ids.has(candidate.id)) throw new RangeError("Duplicate case");
    ids.add(candidate.id);
    const reason = exclusion(candidate, sources, revisions, subjects);
    if (reason) excluded.push({id:candidate.id, reason});
    else subjects.add(candidate.subject);
  }
  return { candidates:subjects.size, reserved:commitments.size, excluded };
}

/**
 * Identify the first documentary, permissions, revision or evidence gap in one case.
 * @responsibility computation
 * @param {Object} candidate - Proposed fragment with independent facts and unresolved question.
 * @param {Map} sources - Indexed attribution and reuse records.
 * @param {Map} revisions - Reacquired evidence digests by source ID.
 * @param {Set} subjects - Already counted route names in this bounded inventory.
 * @returns {string|null} Exclusion reason or null if ready for independent review.
 */
function exclusion(candidate, sources, revisions, subjects) {
  if (candidate.kind !== "documentary" || candidate.derivedFrom) return "derived";
  if (!candidate.subject || subjects.has(candidate.subject)) return "subject";
  if (!candidate.facts?.length || !candidate.question) return "incomplete";
  for (const fact of candidate.facts) {
    const source = sources.get(fact.source);
    if (source?.reuse !== "agency-facts-only") return "unassessed use";
    if (!/^[a-f0-9]{64}$/.test(source.sha256) || revisions.get(source.id) !== source.sha256) return "unverified revision";
    if (!["reported","estimated"].includes(fact.evidenceClass) || fact.observedOn !== null) return "unsupported observation";
  }
  return null;
}
