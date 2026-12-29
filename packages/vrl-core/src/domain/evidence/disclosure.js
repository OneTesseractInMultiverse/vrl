import { choice, collection } from "./fields.js";

const CHANNELS = ["diagram", "description", "identifiers", "json", "source", "links", "filename", "metadata", "attachments"];

/**
 * Interpret one reviewed decision without guessing the sensitivity of text, locations or identifiers.
 * @responsibility computation
 * @param {string} visibility - Reviewer's disclosure class.
 * @param {string} audience - Audience independently authorized by the application.
 * @returns {boolean} Permission to continue checking the remaining channels.
 * @throws {TypeError} Missing or unsupported disclosure class.
 */
export function permitsAudience(visibility, audience) {
  choice(visibility, ["withheld", "restricted", "public"], "visibility");
  return visibility !== "withheld" && !(visibility === "restricted" && audience === "public");
}

/**
 * A single hidden channel or claim blocks the whole edition. Removing it might expose a linked ID or suppress safety information.
 * @responsibility computation
 * @param {Object} snapshot - Source and statement records awaiting publication.
 * @param {Object} policy - Optional per-channel limits on the approved route.
 * @param {string} audience - Trusted recipient class.
 * @returns {boolean} Whether the complete edition may proceed to validation.
 * @throws {TypeError} Invalid channel rules must never be ignored.
 */
export function allChannelsPermitted(snapshot, policy, audience) {
  const { channels = {} } = policy;
  if (typeof channels !== "object" || !channels || Array.isArray(channels)) throw new TypeError("Invalid disclosure channels.");
  for (const [name, visibility] of Object.entries(channels)) {
    choice(name, CHANNELS, "disclosure channel");
    if (!permitsAudience(visibility, audience)) return false;
  }
  for (const items of [snapshot.sources, snapshot.records]) {
    for (const item of collection(items)) {
      if (Object.hasOwn(item, "visibility") && !permitsAudience(item.visibility, audience)) return false;
    }
  }
  return true;
}
