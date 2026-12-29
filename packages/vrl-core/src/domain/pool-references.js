import { applicableFieldSpecification } from "./field-specifications.js";

/**
 * Classify swimming and landing associations against explicit identities without allocating IDs or changing route semantics.
 * Call after field and unique-identity checks; input is raw AST data, not normalized generated identities.
 * @responsibility computation
 * @param {Object[]} elements - Raw elements with valid fields and unique explicit IDs; never mutated.
 * @param {number} maximum - Maximum diagnostic records requested, including the first excess record during compilation.
 * @returns {Object[]} Source-ordered missing/wrong-type problems, with owning and optional target indexes.
 */
export function poolReferenceProblems(elements, maximum = Infinity) {
  const explicit = new Map();
  for (const [index, element] of elements.entries()) if (element.id != null) explicit.set(element.id, index);
  const problems = [];
  for (const [elementIndex, element] of elements.entries()) {
    if (problems.length >= maximum) break;
    const field = element.type === "swim" ? "pool_ref" : "landing_pool_ref";
    if (!Object.hasOwn(element.attributes, field) || applicableFieldSpecification(field, element.type) === null) continue;
    const reference = element.attributes[field];
    const targetIndex = explicit.get(reference);
    if (targetIndex === undefined) problems.push({ kind: "missing", elementIndex, field, reference, targetIndex: null });
    else if (elements[targetIndex].type !== "pool") problems.push({ kind: "type", elementIndex, field, reference, targetIndex });
  }
  return problems;
}

/**
 * Require all authored pool references to resolve before assembling a whole-route normalized model.
 * @responsibility coordinator
 * @param {Object[]} elements - Validated raw elements with unique explicit IDs and syntactically valid fields.
 * @returns {void} Returns normally only when every supplied association names an explicit pool.
 * @throws {RangeError} A reference is missing or names a non-pool element; no input data is modified.
 */
export function requirePoolReferences(elements) {
  const problems = poolReferenceProblems(elements);
  if (problems.length > 0) throw new RangeError(`Invalid pool reference "${problems[0].reference}" (${problems[0].kind}).`);
}
