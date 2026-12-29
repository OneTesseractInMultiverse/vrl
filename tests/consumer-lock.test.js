import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { refreshPackedEntries } from "../scripts/testing/consumer-lock.mjs";

const template = { lockfileVersion: 3, packages: {
  "": { dependencies: { "@subvertic/vrl-core": "file:tarballs/vrl-core.tgz", react: "19.3.0" } },
  "node_modules/@subvertic/vrl-core": { version: "0.1.0", resolved: "file:tarballs/vrl-core.tgz", integrity: "old", dependencies: { obsolete: "1.0.0" }, peerDependencies: { obsolete: ">=1" } },
  "node_modules/react": { version: "19.3.0", resolved: "https://registry.npmjs.org/react/-/react-19.3.0.tgz", integrity: "locked" }
} };
const packed = [{ name: "@subvertic/vrl-core", version: "0.2.0", integrity: "fresh", manifest: { engines: { node: ">=20.0.0" } } }];

test("fresh tarballs replace stale first-party metadata and remove obsolete dependencies", /**
 * Verify fresh tarballs replace stale first-party metadata and remove obsolete dependencies; arrange the
 * scenario and make its single direct assertion. Assertion and setup failures propagate to the test runner.
 * @responsibility coordinator
 * @returns {void} Completes the documented operation; no return value is consumed.
 */ () => {
  const actual = JSON.parse(JSON.stringify(refreshPackedEntries(template, packed)));
  assert.deepEqual(actual.packages["node_modules/@subvertic/vrl-core"], { version: "0.2.0", resolved: "file:tarballs/vrl-core.tgz", integrity: "fresh", engines: { node: ">=20.0.0" } });
});
test("refreshing first-party artifacts preserves locked registry packages and consumer requirements", /**
 * Verify refreshing first-party artifacts preserves locked registry packages and consumer requirements;
 * arrange the scenario and make its single direct assertion. Assertion and setup failures propagate to the
 * test runner.
 * @responsibility coordinator
 * @returns {void} Completes the documented operation; no return value is consumed.
 */ () => {
  const actual = refreshPackedEntries(template, packed);
  assert.deepEqual([actual.packages[""], actual.packages["node_modules/react"]], [template.packages[""], template.packages["node_modules/react"]]);
});
test("refreshing artifacts does not mutate the committed lock template or package metadata", /**
 * Verify refreshing artifacts does not mutate the committed lock template or package metadata; arrange the
 * scenario and make its single direct assertion. Assertion and setup failures propagate to the test runner.
 * @responsibility coordinator
 * @returns {void} Completes the documented operation; no return value is consumed.
 */ () => {
  const before = structuredClone([template, packed]);
  refreshPackedEntries(template, packed);
  assert.deepEqual([template, packed], before);
});
for (const entry of [undefined, { link: true, resolved: "../../packages/vrl-core" }]) {
  test(`a ${entry ? "linked" : "missing"} package cannot pass as an installed tarball`, /**
   * Verify a ${entry ? "linked" : "missing"} package cannot pass as an installed tarball; arrange the scenario
   * and make its single direct assertion. Assertion and setup failures propagate to the test runner.
   * @responsibility coordinator
   * @returns {void} Completes the documented operation; no return value is consumed.
   */ () => {
    assert.throws(/**
     * Exercise refreshPackedEntries so the enclosing assertion can observe its return value or thrown error.
     * @responsibility coordinator
     * @returns {unknown} The result returned by refreshPackedEntries.
     */ () => refreshPackedEntries({ packages: { "node_modules/@subvertic/vrl-core": entry } }, packed), { message: "Missing packed consumer lock entry: @subvertic/vrl-core" });
  });
}

for (const [profile, title] of [["minimum", "Minimum full application"], ["current", "Current application, LTS runtime"], ["current", "Current application, current runtime"]]) {
  test(`the compatibility matrix matches the locked build tools for ` + title, /**
   * Compare the published Vite pair with the versions actually installed for this consumer.
   * @responsibility coordinator
   * @returns {void} Fails if a tool update leaves the matrix stale.
   */ () => {
    const lock = JSON.parse(readFileSync(new URL(`../integration/profiles/${profile}/package-lock.json`, import.meta.url), "utf8"));
    const matrix = readFileSync(new URL("../docs/framework-compatibility.md", import.meta.url), "utf8");
    const row = matrix.split(`| ${title} |`)[1];
    const vite = lock.packages["node_modules/vite"].version;
    const plugin = lock.packages["node_modules/@sveltejs/vite-plugin-svelte"].version;
    assert.equal(row?.split("|")[4]?.trim(), `${vite} / ${plugin}`);
  });
}
