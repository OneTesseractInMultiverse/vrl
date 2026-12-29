// Research only. These pure computations consume declared records, never route instructions.

/**
 * Establish exact identity before joining authored references.
 * @responsibility computation
 * @param {Object[]} records - Named records sharing one identity namespace.
 * @returns {Map} Unique exact IDs mapped to the original read-only records.
 * @throws {RangeError} An ID is missing, blank or repeated.
 */
export function indexRecords(records) {
  const result = new Map();
  for (const record of records) {
    if (typeof record.id !== "string" || !record.id.trim() || result.has(record.id)) throw new RangeError("Invalid or duplicate ID");
    result.set(record.id, record);
  }
  return result;
}

/**
 * Resolve the ordered references candidate in authored order, independent of inventory ordering.
 * @responsibility computation
 * @param {Object} obstacle - Physical feature containing an ordered array of movement IDs.
 * @param {Object[]} movements - Complete movement inventory for this candidate.
 * @returns {Object[]} Referenced movements with their source identities.
 * @throws {RangeError} An identity is ambiguous or an option is missing.
 */
export function orderedOptions(obstacle, movements) {
  const byId = indexRecords(movements);
  const result = [];
  for (const id of obstacle.options) {
    if (!byId.has(id)) throw new RangeError("Dangling option");
    result.push(byId.get(id));
  }
  return result;
}

/**
 * Project the bounded branch candidate, whose adjacent edges carry their own feature ID.
 * @responsibility computation
 * @param {Object} obstacle - Feature shared by the outgoing movements.
 * @param {Object[]} edges - Edges in author order, potentially including other obstacles.
 * @returns {Object[]} Edges owned by this obstacle, before selection or summing.
 */
export function branchOptions(obstacle, edges) {
  const result = [];
  for (const edge of edges) if (edge.owner === obstacle.id) result.push(edge);
  return result;
}

/**
 * Resolve one physical descent without guessing a choice or summing mutually exclusive heights.
 * @responsibility computation
 * @param {Object} obstacle - Stable feature ID, named departure and landing point.
 * @param {Object[]} options - Ordered alternative edges with a known nonnegative drop in meters or null.
 * @param {string[]} selected - Zero or one author-selected movement IDs.
 * @returns {Object} Named options and either one chosen movement with its drop or explicit uncertainty.
 * @throws {RangeError} The group is malformed, unavailable or ambiguous.
 */
export function descentChoice(obstacle, options, selected) {
  indexRecords([obstacle]);
  indexRecords([{ id: obstacle.from }, { id: obstacle.to }]);
  const records = indexRecords(options);
  if (records.size < 2 || selected.length > 1) throw new RangeError("Ambiguous choice");
  const labels = [];
  for (const option of options) {
    if (option.from !== obstacle.from || option.to !== obstacle.to) throw new RangeError("Different endpoints");
    if (option.drop !== null && (!Number.isFinite(option.drop) || option.drop < 0)) throw new RangeError("Invalid drop");
    labels.push(option.id + " " + option.kind + (option.unavailable ? " (unavailable)" : ""));
  }
  const choice = records.get(selected[0]);
  if (selected.length && (!choice || choice.unavailable)) throw new RangeError("Invalid selection");
  return { obstacle: obstacle.id, alternatives: labels, movement: choice?.id ?? null, drop: choice?.drop ?? null };
}
