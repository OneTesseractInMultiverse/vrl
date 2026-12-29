const METRES = new Set(["height", "rope", "depth", "distance", "stages", "redirection", "redirections", "traverse",
  "entrance_elevation", "exit_elevation", "total_descent", "total_distance", "vertical_gain", "descent"]);
const EXPECTED = new Map([["rappel", ["height", "rope", "anchor", "anchor_count"]], ["pool", ["depth"]],
  ["walk", ["distance"]], ["swim", ["distance"]], ["downclimb", ["height"]]]);

/**
 * Identify the domain unit even when the author explicitly supplies an unknown measurement.
 * @responsibility computation
 * @param {string} field - Canonical attribute name, never an untyped extension.
 * @returns {string|null} Metric, percentage or count unit, otherwise null for a categorical fact.
 */
function unitFor(field) {
  if (METRES.has(field)) return "m";
  if (field === "inclination") return "%";
  return field === "anchor_count" ? "count" : null;
}

/**
 * Inventory one owner in stable field order. Omitted values stay distinct from explicit uncertainty.
 * @responsibility computation
 * @param {Object} owner - Source ordinal, element kind and stable ID, or the document owner.
 * @param {Object} attributes - Normalized typed fields selected by the compiler.
 * @param {Object|undefined} extensions - Uninterpreted authored text, separate from typed declarations.
 * @returns {Object[]} Presentation facts without translation, coordinates or rendering choices.
 */
function fieldFacts(owner, attributes, extensions) {
  const fields = { ...extensions, ...attributes };
  const names = new Set([...Object.keys(fields), ...(EXPECTED.get(owner.ownerType) ?? [])]);
  const facts = [];
  for (const field of [...names].sort()) {
    const origin = Object.hasOwn(attributes, field) ? "declaration" : Object.hasOwn(fields, field) ? "extension" : "omission";
    const value = fields[field] ?? null;
    const certainty = origin === "omission" ? "omitted" : origin === "declaration" && value === "unknown" ? "unknown" : "recorded";
    facts.push({ ...owner, field, value, origin, certainty, unit: origin === "extension" ? null : unitFor(field) });
  }
  return facts;
}

/**
 * Adapt only inventoried fields to the renderer's existing owner view. Never invent a declaration for a missing field.
 * @responsibility computation
 * @param {Object[]} facts - Ordered fields of one owner.
 * @param {string} origin - Declaration or extension namespace to preserve.
 * @returns {Object} New field dictionary, retaining typed measurements and ordered arrays.
 */
function fieldsByOrigin(facts, origin) {
  const entries = [];
  for (const fact of facts) if (fact.origin === origin) entries.push([fact.field, fact.value]);
  return Object.fromEntries(entries);
}

/**
 * Build a common source-ordered inventory and projections for diagrams, marker geometry and text.
 * @responsibility computation
 * @param {Object} route - Normalized route whose owner IDs and typed values are authoritative.
 * @param {Object} traversal - Canonical motion and annotation ownership from the domain.
 * @returns {Object} Flat typed facts, owner views and canonical associations indexed by source position.
 */
export function publicationInventory(route, traversal) {
  const technical = new Map(), annotations = new Map(), elements = [];
  for (const segment of traversal.segments) if (segment.kind === "technical") technical.set(segment.elementIndex, segment);
  for (const item of traversal.annotations) annotations.set(item.elementIndex, item.pointIndex);
  const metadata = fieldFacts({ ownerId: null, elementIndex: null, ownerType: "route" }, route.metadata ?? {}, route.extensions);
  const facts = [...metadata];
  for (const [elementIndex, element] of route.elements.entries()) {
    const owner = { ownerId: element.id, ownerType: element.type, elementIndex };
    const identity = { ...owner, field: "identity", value: element.label ?? null, origin: "identity", certainty: "recorded", unit: null };
    const fields = fieldFacts(owner, element.attributes, element.extensions);
    facts.push(identity, ...fields);
    const motion = technical.get(elementIndex);
    if (motion) {
      facts.push({ ...owner, field: "direction", value: motion.direction, origin: "traversal", certainty: "recorded", unit: null },
        { ...owner, field: "delta", value: motion.verticalDeltaMeters, origin: "traversal",
          certainty: motion.verticalDeltaMeters === null ? "unknown" : "derived", unit: "m" });
    }
    if (annotations.has(elementIndex)) facts.push({ ...owner, field: "boundary", value: annotations.get(elementIndex),
      origin: "traversal", certainty: "derived", unit: null });
    elements.push({ ...element, id: identity.ownerId, type: identity.ownerType, attributes: fieldsByOrigin(fields, "declaration"),
      extensions: fieldsByOrigin(fields, "extension") });
  }
  return { facts, technical, annotations, route: { name: route.name, elements,
    metadata: fieldsByOrigin(metadata, "declaration"), extensions: fieldsByOrigin(metadata, "extension") } };
}
