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
  | { readonly kind: "route" }
  | { readonly kind: "feature" | "station"; readonly id: string }
  | { readonly kind: "segment"; readonly from: string; readonly to: string };
export interface EvidenceSource {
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
export type EvidenceDetail = { readonly kind: "report" } | WaterObservation | WaterForecast | StationHardware | StationCondition;
export type AssessedDetail = { readonly kind: "report" }
  | StationHardware
  | ((WaterObservation | StationCondition) & { readonly status: "unchecked" | "future" | "stale" | "within-review-period" })
  | (WaterForecast & { readonly status: "future" | "applicable" | "expired" });
export interface EvidenceRecord {
  readonly id: string;
  readonly sourceId: string;
  readonly scope: EvidenceScope;
  readonly wording: string;
  readonly observedAt: EvidenceInstant | null;
  readonly confidence: "reported" | "observed" | "inferred" | "unknown";
  readonly conflict: "unreviewed" | "disputed" | "undisputed";
  readonly detail: EvidenceDetail;
}
/** Application input port. An adapter supplies one immutable snapshot for the selected route revision. */
export interface EvidenceSnapshot {
  readonly version: 1;
  readonly routeRevision: string;
  readonly evidenceRevision: string;
  readonly sources: readonly EvidenceSource[];
  readonly records: readonly EvidenceRecord[];
}
export interface AssessedRecord extends Omit<EvidenceRecord, "sourceId" | "detail"> {
  readonly detail: AssessedDetail;
  readonly source: EvidenceSource;
}
export interface EvidenceAssessment extends EvidenceContext {
  readonly evidenceRevision: string;
  readonly records: readonly AssessedRecord[];
}
