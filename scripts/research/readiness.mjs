const requirements = [
  "release", "correctness", "disclosure", "independentCases",
  "holdouts", "accessibility", "practitioners", "delivery"
];

/**
 * Screen the evidence for one declared publication scope. Eligibility permits human review only.
 * @responsibility computation
 * @param {string} revision - Frozen release, document and trial revision key.
 * @param {string} mode - One output format, reader configuration and language key.
 * @param {Object} record - Mode-specific study results and references to the underlying evidence.
 * @returns {string[]} Blocking evidence gaps in stable review order. Empty means ready for review.
 * @throws {RangeError} Missing or ambiguous scope.
 */
export function readinessGaps(revision,mode,record) {
  if (typeof revision !== "string" || !revision.trim() || typeof mode !== "string" || !mode.trim()) {
    throw new RangeError("Explicit review scope required");
  }
  if (record?.revision !== revision || record.mode !== mode) return ["scope"];
  const gaps = [];
  for (const key of requirements) {
    const item = record.reports?.[key];
    if (item?.passed !== true || typeof item.receipt !== "string" || !item.receipt.trim() ||
        item.revision !== revision || item.mode !== mode) gaps.push(key);
  }
  for (const key of ["silentLosses","contradictions","inventions","materialMisreadings","missedFaults"]) {
    if (record[key] !== 0) gaps.push(key);
  }
  return gaps;
}
