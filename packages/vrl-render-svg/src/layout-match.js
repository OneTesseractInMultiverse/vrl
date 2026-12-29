import { createTraversal, routeElevationProfile } from "@subvertic/vrl-core";

/**
 * Compare normalized data without relying on object identity or dictionary insertion order.
 * @responsibility computation
 * @param {unknown} expected - Compiler value from the current model.
 * @param {unknown} actual - Corresponding value stored with the drawing.
 * @param {number} depth - Remaining nesting budget, initially eight levels for the shallow attribute schema.
 * @returns {boolean} Whether both values agree, preserving list order and rejecting excess nesting.
 */
function sameValue(expected, actual, depth = 8) {
  if (expected === actual) return true;
  if (!depth || !expected || !actual || typeof expected !== "object" || typeof actual !== "object" ||
      Array.isArray(expected) !== Array.isArray(actual)) return false;
  const keys = Object.keys(expected);
  if (keys.length !== Object.keys(actual).length) return false;
  for (const key of keys) {
    if (!Object.hasOwn(actual, key) || !sameValue(expected[key], actual[key], depth - 1)) return false;
  }
  return true;
}

/**
 * Match every renderable element field while allowing a new parser source location.
 * @responsibility computation
 * @param {Object|null} expected - Model owner, or null for a connection or virtual boundary.
 * @param {Object|null} placed - Element copy carried by the supplied layout.
 * @returns {boolean} Whether labels, identity, authored attributes and extensions agree.
 */
function sameOwner(expected, placed) {
  return expected === placed || Boolean(expected && placed && expected.type === placed.type &&
    expected.id === placed.id && expected.label === placed.label &&
    sameValue(expected.attributes, placed.attributes) && sameValue(expected.extensions, placed.extensions));
}

/**
 * Validate a positioned boundary against its route owner and, when supplied, its physical point.
 * @responsibility computation
 * @param {Object} route - Normalized route containing the expected elements.
 * @param {Object} point - Point or segment endpoint being checked.
 * @param {Object} canonical - Traversal boundary specifying the expected source index.
 * @param {Object|undefined} position - Optional independent point projection for this boundary.
 * @returns {void} Completes after checking the boundary and its coordinates.
 * @throws {RangeError} Boundary, owner or endpoint geometry contradicts the route.
 */
function requireBoundary(route, point, canonical, position) {
  const owner = canonical.elementIndex === null ? null : route.elements[canonical.elementIndex];
  if (point.elementIndex !== canonical.elementIndex || !sameOwner(owner, point.element) ||
      position && (point.x !== position.x || point.y !== position.y)) {
    throw new RangeError("Layout point ownership and coordinates must match the route and canonical traversal.");
  }
}

/**
 * Reject stale geometry or content before either scene is prepared.
 * @responsibility coordinator
 * @param {Object} route - Normalized route view used for text and accessibility.
 * @param {Object} layout - Validated layout used for drawing and measurements.
 * @param {boolean} requirePoints - Whether this format requires the explicit physical point projection.
 * @returns {Object} Matched canonical traversal, reused for row grouping.
 * @throws {RangeError} The layout represents another revision or contradicts the traversal.
 */
export function requireMatchingLayout(route, layout, requirePoints) {
  const traversal = route.traversal ?? createTraversal(route.elements);
  const profile = routeElevationProfile(route);
  if (profile?.entranceMeters !== layout.elevation?.entranceMeters || profile?.exitMeters !== layout.elevation?.exitMeters) {
    throw new RangeError("Layout elevations must match the route profile.");
  }
  if ((requirePoints || layout.points) && layout.points?.length !== traversal.points.length ||
      layout.nodes.length !== route.elements.length || layout.segments.length !== traversal.segments.length) {
    throw new RangeError("Rendering requires a complete canonical layout for this route.");
  }
  const byOwner = new Map();
  for (const [index, point] of (layout.points ?? []).entries()) {
    if (point.elementIndex !== traversal.points[index].elementIndex) throw new RangeError("Layout point ownership must match the traversal.");
    byOwner.set(point.elementIndex, point);
  }
  const seen = new Set();
  for (const node of layout.nodes) {
    const expected = route.elements[node.elementIndex];
    if (!Number.isInteger(node.elementIndex) || seen.has(node.elementIndex) || !sameOwner(expected, node.element) || node.id !== expected.id) {
      throw new RangeError("Layout nodes must identify every route element exactly once and match its facts.");
    }
    const point = byOwner.get(node.elementIndex);
    if (point && (point.x !== node.x || point.y !== node.y || point.elevationMeters !== node.elevationMeters ||
        point.elevationSource !== node.elevationSource)) throw new RangeError("Layout node and point coordinates or elevations disagree.");
    seen.add(node.elementIndex);
  }
  for (const [index, point] of (layout.points ?? []).entries()) requireBoundary(route, point, traversal.points[index]);
  for (const [index, segment] of traversal.segments.entries()) {
    const placed = layout.segments[index];
    const owner = segment.elementIndex === null ? null : route.elements[segment.elementIndex];
    if (placed.from !== segment.from || placed.to !== segment.to || placed.elementIndex !== segment.elementIndex ||
        placed.direction !== segment.direction || placed.verticalDeltaMeters !== segment.verticalDeltaMeters ||
        placed.kind !== segment.kind || !sameOwner(owner, placed.element)) {
      throw new RangeError("Layout segment ownership must match the route, canonical direction and physical delta.");
    }
    requireBoundary(route, placed.start, traversal.points[segment.from], layout.points?.[segment.from]);
    requireBoundary(route, placed.end, traversal.points[segment.to], layout.points?.[segment.to]);
  }
  return traversal;
}
