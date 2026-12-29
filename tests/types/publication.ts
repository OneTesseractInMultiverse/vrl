import {compileRoute, reviewRoutePublication, type PublicationReview} from "@subvertic/vrl-core";
const source = "route A\nwalk";
const review: PublicationReview = { approvedSource: source, audience: "private", purpose: "fragment", revision: "example" };
const accepted: boolean = reviewRoutePublication(compileRoute(source), review).accepted;
// @ts-expect-error An unclassified publication target is invalid.
reviewRoutePublication(compileRoute(source), {...review, purpose: "anywhere"});
