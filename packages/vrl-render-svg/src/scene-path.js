import { assertFiniteNumber } from "@subvertic/vrl-core";

/**
 * Check every coordinate before inserting it into trusted path commands. The serializer owns attribute encoding.
 * @responsibility computation
 * @param {TemplateStringsArray} parts - Fixed command literals supplied by the renderer.
 * @param {number[]} coordinates - Positional substitutions in SVG drawing units.
 * @returns {string} Unescaped path data containing only the command literals and finite numbers.
 * @throws {TypeError} A substitution is not a number.
 * @throws {RangeError} A substitution is infinite or NaN.
 */

export function scenePath(parts, ...coordinates) {
  coordinates.forEach(/**
   * Reject a malformed coordinate before any substitution is converted to text.
   * @responsibility computation
   * @param {number} value - One proposed SVG drawing coordinate.
   * @returns {void} Completes only for a finite number.
   * @throws {TypeError} The supplied value is nonnumeric.
   * @throws {RangeError} The supplied number is infinite or NaN.
   */ (value) => assertFiniteNumber(value, "Scene path coordinate"));
  return parts.reduce(/**
   * Interleave the checked numbers with the fixed commands in template order.
   * @responsibility computation
   * @param {string} path - Completed prefix, initially the first command literal.
   * @param {string} part - Literal following this coordinate.
   * @param {number} index - Index of the following literal, starting at one.
   * @returns {string} Path prefix ending immediately after the appended literal.
   */ (path, part, index) => path + coordinates[index - 1] + part);
}
