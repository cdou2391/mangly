#!/usr/bin/env node
/**
 * Decides, for one run of the Build APK workflow, whether to build the app and whether to publish the result as a release.
 *
 *   - a pushed `v*` tag: build, and publish (the tag is the release)
 *   - a push to a branch: build and publish a new release unless every file it changed is documentation
 *     (docs/ or a .md file), in which case there is nothing new to ship; "[skip release]" in the first line of the
 *     last commit's message builds but does not publish. When the changed files cannot be listed, it counts as a code change.
 *   - "Run workflow" by hand: build; publish only when the `publish` box is ticked.
 *
 * Reads EVENT_NAME, REF_TYPE, PUBLISH_INPUT, MESSAGE and FILES_FILE (changed file names, one per line) from the environment and
 * writes `build`, `publish` and `reason` to GITHUB_OUTPUT.
 */
const fs = require("fs");

const isDocs = (file) => file.startsWith("docs/") || /\.md$/i.test(file);

function plan({ event, refType, files = [], message = "", publishInput = false }) {
  if (refType === "tag") return { build: true, publish: true, reason: "a version tag was pushed" };
  if (event === "workflow_dispatch") {
    const publish = publishInput === true || publishInput === "true";
    return { build: true, publish, reason: publish ? "started by hand, publishing" : "started by hand, artifact only" };
  }
  const changed = files.map((f) => f.trim()).filter(Boolean);
  if (changed.length > 0 && changed.every(isDocs)) return { build: false, publish: false, reason: "only documentation changed" };
  // Only the first line (the subject) counts, so a message that merely talks about "[skip release]" in its body does not trigger it.
  const subject = String(message).split("\n")[0];
  if (/\[skip release\]/i.test(subject)) return { build: true, publish: false, reason: "the commit says [skip release]" };
  return { build: true, publish: true, reason: "the app changed" };
}

function main() {
  const file = process.env.FILES_FILE;
  const files = file && fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n") : [];
  const result = plan({
    event: process.env.EVENT_NAME,
    refType: process.env.REF_TYPE,
    files,
    message: process.env.MESSAGE || "",
    publishInput: process.env.PUBLISH_INPUT,
  });
  console.log(`build=${result.build} publish=${result.publish} (${result.reason})`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `build=${result.build}\npublish=${result.publish}\nreason=${result.reason}\n`);
}

if (require.main === module) main();

module.exports = { plan, isDocs };
