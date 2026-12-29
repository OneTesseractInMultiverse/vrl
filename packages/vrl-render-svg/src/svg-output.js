/**
 * Collect serialized chunks in document order, enforcing the same limit across every fragment.
 * @responsibility computation
 * @param {Iterable<string>} chunks - Lazily serialized layers or elements, including all markup and whitespace.
 * @param {number} maximum - Maximum complete document length in UTF-16 code units.
 * @returns {string[]} Bounded document parts or independently printable SVG blocks.
 * @throws {RangeError} Adding a chunk would exceed the inclusive output limit.
 */
export function collectSvgChunks(chunks, maximum = 8 * 1024 * 1024) {
  const parts = [];
  let length = 0;
  for (const chunk of chunks) {
    length += chunk.length;
    if (length > maximum) throw new RangeError(`SVG output exceeds ${maximum} UTF-16 code units.`);
    parts.push(chunk);
  }
  return parts;
}

/**
 * Assemble one standalone SVG with the shared aggregate serialization budget.
 * @responsibility coordinator
 * @param {Iterable<string>} chunks - Trusted serializer output in document order.
 * @param {number} maximum - Optional UTF-16 limit, defaulting to the common SVG budget.
 * @returns {string} Complete document after the size guard has passed.
 */
export function joinSvgDocument(chunks, maximum) {
  return collectSvgChunks(chunks, maximum).join("");
}
