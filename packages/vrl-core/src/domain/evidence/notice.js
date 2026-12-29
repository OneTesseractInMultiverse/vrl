import { choice, freshness, period, text } from "./fields.js";

/**
 * Validate the authority locator without following it or accepting embedded credentials.
 * @responsibility computation
 * @param {string} locator - Citation for the dated bulletin.
 * @returns {void} Returns after confirming an HTTP(S) reference.
 * @throws {TypeError} Invalid URL, unsupported protocol or credentials in a source URL.
 */
function checkAuthorityLink(locator) {
  const url = new URL(locator);
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new TypeError("Expected an authority URL without credentials.");
  }
}

/**
 * Compare only explicit activity and intended reader. The geographic target and exception text still constrain the claim.
 * @responsibility computation
 * @param {Object} record - Notice and scope from the reviewed document.
 * @param {Object} identity - Application-supplied audience and activity.
 * @returns {string} Scope comparison without granting access or translating activity terms.
 */
function scopeMatch(record, identity) {
  const { activity, audience } = record.detail;
  if (activity !== identity.activity || (audience !== "all" && audience !== identity.audience)) return "other-context";
  return record.scope.kind === "unknown" ? "unresolved" : "same-context";
}

/**
 * Preserve a notice as its own scoped statement. No local rule becomes a compiler invariant.
 * @responsibility computation
 * @param {Object} record - Source claim with explicit force and documented conditions.
 * @param {Object} source - Resolved authority and dated reference.
 * @param {Object} binding - Frozen revision identity and evaluation time.
 * @returns {Object} Notice details with independent audience, time-window and review comparisons.
 */
export function noticeDetail(record, source, binding) {
  checkAuthorityLink(source.locator);
  const item = record.detail;
  return {
    kind: "notice", jurisdiction: text(item.jurisdiction, "jurisdiction"),
    activity: text(item.activity, "activity"), contact: text(item.contact, "contact"),
    audience: choice(item.audience, ["all", "public", "private", "operator"], "notice audience"),
    force: choice(item.force, ["mandatory", "advisory"], "force"),
    measure: choice(item.measure, ["permit", "limit", "closure", "suspension"], "measure"),
    condition: text(item.condition, "condition"),
    exceptions: item.exceptions === null ? null : text(item.exceptions, "exceptions"),
    scopeMatch: scopeMatch(record, binding.identity),
    checkedAt: item.checkedAt, reviewBy: item.reviewBy,
    freshness: freshness(item.checkedAt, item.reviewBy, binding.now),
    from: item.from, until: item.until, window: period(item.from, item.until, binding.now)
  };
}
