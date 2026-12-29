import { assessRouteEvidence, compileRoute } from "@subvertic/vrl-core";
import type { EvidenceAssessment, EvidenceSnapshot } from "@subvertic/vrl-core";
const snapshot: EvidenceSnapshot = { version: 1, routeRevision: "r1", evidenceRevision: "e1", sources: [], records: [] };
const result = compileRoute("route A");
const review: EvidenceAssessment = assessRouteEvidence(result, snapshot, { routeRevision: "r1", at: "2026-09-02T12:00:00Z", audience: "private", activity: "canyoning" });
// @ts-expect-error Consumers must make a new revision instead of mutating evidence.
review.records.push({});
// @ts-expect-error Evaluation requires an explicit timestamp.
assessRouteEvidence(result, snapshot, { routeRevision: "r1", activity: "canyoning", audience: "private" });
