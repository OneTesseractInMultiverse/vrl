/** Explicit UTC or offset instant, with seconds and optional three-digit milliseconds. */
export type EvidenceInstant = string;
export type EvidenceAudience = "public" | "operator" | "private";
export interface EvidenceContext {
  readonly routeRevision: string;
  readonly at: EvidenceInstant;
  readonly activity: string;
  readonly audience: EvidenceAudience;
}
export type EvidenceScope =
  | { readonly kind: "route" | "unknown" }
  | { readonly kind: "phase"; readonly phase: "approach" | "canyon" | "return" }
  | { readonly kind: "bypass"; readonly name: string; readonly from: string; readonly to: string }
  | { readonly kind: "feature" | "station"; readonly id: string }
  | { readonly kind: "segment"; readonly from: string; readonly to: string };
export type EvidenceVisibility = "public" | "restricted" | "withheld";
export interface EvidenceSource {
  readonly visibility?: EvidenceVisibility;
  readonly id: string;
  readonly issuer: string;
  readonly locator: string;
  readonly revision: string;
  readonly retrievedAt: EvidenceInstant;
  readonly reuse: string;
}
export type WaterObservation = Readonly<{
  kind: "water"; location: string; method: string; reviewBy: EvidenceInstant;
  depthMeters?: number | "unknown"; flow?: "dry" | "low" | "medium" | "high" | "unknown";
}>;
export type WaterForecast = Readonly<{
  kind: "forecast"; location: string; issuedAt: EvidenceInstant; from: EvidenceInstant; until: EvidenceInstant;
}>;
export type StationHardware = Readonly<{
  kind: "hardware"; type: string; count: number; installedYear: number | null; replaces: string | null;
}>;
export type StationCondition = Readonly<{
  kind: "condition"; componentId: string | null; reviewBy: EvidenceInstant;
}>;
export type AuthorityNotice = Readonly<{
  kind: "notice"; jurisdiction: string; contact: string; activity: string; audience: EvidenceAudience | "all";
  force: "mandatory" | "advisory"; measure: "permit" | "limit" | "closure" | "suspension";
  condition: string; exceptions: string | null; checkedAt: EvidenceInstant | null; reviewBy: EvidenceInstant;
  from: EvidenceInstant; until: EvidenceInstant | null;
  correction?: Readonly<{ reason: "withdrawn" | "superseded"; at: EvidenceInstant; sourceId: string }>;
}>;
export type AssessedNotice = Omit<AuthorityNotice, "correction"> & Readonly<{
  correction?: Readonly<{ reason: "withdrawn" | "superseded"; at: EvidenceInstant; source: EvidenceSource }>;
  freshness: "unchecked" | "future" | "stale" | "within-review-period";
  scopeMatch: "other-context" | "unresolved" | "same-context";
  window: "future" | "applicable" | "expired" | "withdrawn" | "superseded";
}>;
export type EvidenceDetail = AuthorityNotice | { readonly kind: "report" } | WaterObservation | WaterForecast | StationHardware | StationCondition;
export type AssessedDetail = { readonly kind: "report" }
  | StationHardware | AssessedNotice
  | ((WaterObservation | StationCondition) & { readonly status: "unchecked" | "future" | "stale" | "within-review-period" })
  | (WaterForecast & { readonly status: "future" | "applicable" | "expired" });
export interface EvidenceRecord {
  readonly visibility?: EvidenceVisibility;
  readonly id: string;
  readonly sourceId: string;
  readonly scope: EvidenceScope;
  readonly wording: string;
  readonly observedAt: EvidenceInstant | null;
  readonly confidence: "reported" | "observed" | "inferred" | "unknown";
  readonly conflict: "unreviewed" | "disputed" | "undisputed";
  readonly detail: EvidenceDetail;
}
export type OperatorCategory = "briefing" | "procedure" | "emergency";
export type OperatorDocument = Readonly<{
  id: string; category: OperatorCategory; revision: string; locator: string | null;
  routeRevision: string; evidenceRevision: string; reviewBy: EvidenceInstant; hazardIds: readonly string[];
}>;
export type OperatorReview = Readonly<{
  missing: readonly OperatorCategory[];
  references: readonly (OperatorDocument & { readonly warnings: readonly string[] })[];
}>;
/** Application input port. An adapter supplies one immutable snapshot for the selected route revision. */
export interface EvidenceSnapshot {
  readonly version: 1;
  readonly routeRevision: string;
  readonly evidenceRevision: string;
  readonly sources: readonly EvidenceSource[];
  readonly records: readonly EvidenceRecord[];
  readonly operatorDocuments?: readonly OperatorDocument[];
}
export interface AssessedRecord extends Omit<EvidenceRecord, "sourceId" | "detail" | "visibility"> {
  readonly detail: AssessedDetail;
  readonly source: EvidenceSource;
}
export interface EvidenceAssessment extends EvidenceContext {
  readonly evidenceRevision: string;
  readonly records: readonly AssessedRecord[];
}

export interface EvidenceEditionContext extends EvidenceContext {
  readonly publisher: string;
  readonly contact: string;
  readonly reviewedAt: EvidenceInstant | null;
  readonly reviewBy: EvidenceInstant;
  readonly refreshFailed?: boolean;
}
export interface EvidencePolicy {
  readonly approvedSource: string;
  readonly routeRevision: string;
  readonly evidenceRevision: string;
  readonly visibility: EvidenceVisibility;
  readonly channels?: Readonly<Partial<Record<
    "diagram" | "description" | "identifiers" | "json" | "source" | "links" | "filename" | "metadata" | "attachments",
    EvidenceVisibility
  >>>;
}
export type EvidenceEdition = Readonly<{
  routeRevision: string; evidenceRevision: string; exportedAt: EvidenceInstant; publisher: string; contact: string;
  reviewedAt: EvidenceInstant | null; reviewBy: EvidenceInstant; refreshFailed: boolean;
  operator: OperatorReview | null;
  reviewStatus: "unchecked" | "future" | "stale" | "within-review-period"; text: string;
}>;
