// Isolated, edition-specific research probe. No grade calculation from route facts.

/**
 * Inspect one reported grade while preserving the entire original record.
 * @responsibility computation
 * @param {Object} record - Literal text with optional issuer, scheme, edition, components and conditions.
 * @returns {Object} Original report and whether the declared table could be checked.
 * @throws {RangeError} Missing literal, malformed supported spelling or contradictory components.
 */
export function inspectGrade(record) {
  if (typeof record.literal !== "string" || !record.literal.trim()) throw new RangeError("Missing literal");
  if (record.issuer !== "FFME" || record.scheme !== "canyonisme" || record.edition !== "2015-11-28") {
    return { record, status:"unreviewed scheme or edition" };
  }
  return inspectFrench2015(record);
}

/**
 * Compare only the two example spellings within the printed table, without extrapolating its open scales.
 * @responsibility computation
 * @param {Object} record - Report explicitly associated with the 2015 FFME classification.
 * @returns {Object} Report plus a consistency status, without inferred route difficulty.
 * @throws {RangeError} Invalid syntax or a difference between reported parts and literal.
 */
function inspectFrench2015(record) {
  const text = record.literal.trim();
  const match = /^v([1-9]\d*) a([1-9]\d*) ([IVX]+)$/.exec(text) || /^([1-9]\d*)\.([1-9]\d*)\.([IVX]+)$/.exec(text);
  if (!match || !/^(?:X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|V?I{1,3}|V)$/.test(match[3])) {
    throw new RangeError("Unexpected grade spelling");
  }
  const [,vertical,aquatic,commitment] = match;
  const printed = /^[1-7]$/.test(vertical) && /^[1-7]$/.test(aquatic) && ["I","II","III","IV","V","VI"].includes(commitment);
  if (!printed) return { record, status:"outside printed table" };
  if (record.components !== undefined) {
    const expected = { vertical:Number(vertical), aquatic:Number(aquatic), commitment };
    if (!record.components || Object.keys(record.components).length !== 3) throw new RangeError("Incomplete components");
    for (const key of Object.keys(expected)) {
      if (record.components[key] !== expected[key]) throw new RangeError("Inconsistent components");
    }
  }
  return { record, status:"consistent spelling" };
}
