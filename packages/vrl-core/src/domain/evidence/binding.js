import { choice, collection, instant, text, uniqueId } from "./fields.js";

/**
 * Check the snapshot edition against the application-owned immutable route revision and index explicit syntax IDs.
 * @responsibility computation
 * @param {Object} result - Successful compilation including the raw AST.
 * @param {Object} snapshot - Versioned companion from the evidence port.
 * @param {Object} context - Independently supplied revision, activity, audience and evaluation time.
 * @returns {Object} Stable binding and explicit targets for subsequent validation.
 * @throws {RangeError} Incompatible revision, failed compilation or ambiguous target.
 */
export function bindEvidence(result, snapshot, context) {
  if (result.ok !== true) throw new RangeError("Evidence requires a successful compilation.");
  if (snapshot.version !== 1 || snapshot.routeRevision !== text(context.routeRevision, "routeRevision")) {
    throw new RangeError("Evidence version or route revision mismatch.");
  }
  const targets = new Map();
  for (const [index, element] of result.ast.elements.entries()) {
    if (element.id != null) targets.set(uniqueId(targets, element.id), { index, type: element.type });
  }
  return {
    targets,
    now: instant(context.at, "at"),
    identity: {
      routeRevision: context.routeRevision,
      evidenceRevision: text(snapshot.evidenceRevision, "evidenceRevision"),
      at: context.at,
      activity: text(context.activity, "activity"),
      audience: choice(context.audience, ["public", "private", "operator"], "audience")
    }
  };
}

/**
 * Copy only recognized provenance fields into a private lookup. Preserve report time separately from retrieval.
 * @responsibility computation
 * @param {Array} sources - Independently versioned references already acquired by an adapter.
 * @returns {Map} Frozen provenance records keyed by exact ID.
 * @throws {TypeError} Invalid retrieval instant or missing source information.
 */
export function sourceIndex(sources) {
  const index = new Map();
  for (const source of collection(sources)) {
    const id = uniqueId(index, source.id);
    instant(source.retrievedAt, "retrievedAt");
    index.set(id, Object.freeze({
      id, issuer: text(source.issuer, "issuer"), locator: text(source.locator, "locator"),
      revision: text(source.revision, "revision"), retrievedAt: source.retrievedAt,
      reuse: text(source.reuse, "reuse")
    }));
  }
  return index;
}

/**
 * Resolve one explicit syntax target. Auto-numbered normalized identities are deliberately unavailable.
 * @responsibility computation
 * @param {Map} targets - Explicit element identities and source indexes.
 * @param {string} id - Exact authored identity.
 * @returns {Object} Original source index and element type.
 * @throws {RangeError} Reference cannot be tied to an explicit feature.
 */
export function target(targets, id) {
  if (!targets.has(id)) throw new RangeError("Missing explicit evidence target: " + text(id, "target"));
  return targets.get(id);
}

/**
 * Bind the smallest supported target without inventing an association from coordinates or sequence.
 * @responsibility computation
 * @param {Object} scope - Target variant from a companion record.
 * @param {Map} targets - Available explicit elements.
 * @returns {Object} Immutable, independently owned scope.
 * @throws {RangeError} Invalid station owner or unordered segment.
 */
export function bindScope(scope, targets) {
  const kind = choice(scope.kind, ["route", "feature", "station", "segment", "unknown", "phase", "bypass"], "scope");
  if (kind === "route" || kind === "unknown") return Object.freeze({ kind });
  if (kind === "phase") return Object.freeze({ kind, phase: choice(scope.phase, ["approach", "canyon", "return"], "phase") });
  if (kind === "segment" || kind === "bypass") {
    if (target(targets, scope.from).index >= target(targets, scope.to).index) throw new RangeError("Expected forward evidence segment.");
    if (kind === "bypass") return Object.freeze({ kind, name: text(scope.name, "bypass name"), from: scope.from, to: scope.to });
    return Object.freeze({ kind, from: scope.from, to: scope.to });
  }
  const owner = target(targets, scope.id);
  if (kind === "station" && !["rappel", "climb", "downclimb"].includes(owner.type)) {
    throw new RangeError("Station scope requires a technical owner.");
  }
  return Object.freeze({ kind, id: scope.id });
}
