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
export type EvidenceDetail = { readonly kind: "report" };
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
export interface AssessedRecord extends Omit<EvidenceRecord, "sourceId"> {
  readonly source: EvidenceSource;
}
export interface EvidenceAssessment extends EvidenceContext {
  readonly evidenceRevision: string;
  readonly records: readonly AssessedRecord[];
}
