#!/usr/bin/env node
/**
 * The app's version, worked out from the git tags instead of being typed in. The tags (v0.1.4, v0.1.5, ...) are the one place
 * a version lives; the build writes the result into app.json and package.json inside its own workspace, so nothing is
 * committed back and nothing can fall out of step.
 *
 *   node scripts/release-version.js                 # the next patch after the latest tag (v0.1.4 -> 0.1.5)
 *   node scripts/release-version.js --bump minor    # the next minor (v0.1.4 -> 0.2.0); also: major, patch
 *   node scripts/release-version.js --tag v0.3.0    # exactly this tag (when a tag is what is being built)
 *   add --dry-run to print the version without writing any file
 *
 * `previous` (the release tag just below the version) is also handed to the workflow, for the release notes.
 *
 * It also sets the Android versionCode, which has to rise with every release for Android to accept one build over another:
 * 0.1.5 -> 105 (major * 10000 + minor * 100 + patch; minor and patch stay under 100).
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

/** [major, minor, patch] of a release tag such as "v0.1.4"; null for anything else (a pre-release, a stray tag). */
function parseTag(tag) {
  const m = TAG.exec(String(tag).trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** The highest version among the tags, as [major, minor, patch]; null when none is a release tag. */
function latest(tags) {
  const versions = tags.map(parseTag).filter(Boolean);
  return versions.length ? versions.sort(compare)[versions.length - 1] : null;
}

/** The version that follows the latest tag: "patch" (default), "minor" or "major". With no tag yet, 0.1.0. */
function next(tags, bump = "patch") {
  const last = latest(tags);
  if (!last) return "0.1.0";
  const [major, minor, patch] = last;
  switch (bump) {
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "major":
      return `${major + 1}.0.0`;
    default:
      throw new Error(`Unknown bump "${bump}": use patch, minor or major.`);
  }
}

/** The highest release tag below `version` ("v0.1.4" for 0.1.5), for "what changed since"; "" when there is none. */
function previous(tags, version) {
  const here = parseTag(`v${version}`);
  const below = tags.map((t) => [t.trim(), parseTag(t)]).filter(([, v]) => v && here && compare(v, here) < 0);
  below.sort((a, b) => compare(a[1], b[1]));
  return below.length ? below[below.length - 1][0] : "";
}

/** The Android versionCode for a "x.y.z" version. */
function versionCode(version) {
  const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!parts) throw new Error(`"${version}" is not a x.y.z version.`);
  const [major, minor, patch] = parts.slice(1).map(Number);
  if (minor > 99 || patch > 99) throw new Error(`"${version}": minor and patch must stay under 100 for the versionCode.`);
  return major * 10000 + minor * 100 + patch;
}

/** Writes the version into app.json (version and android.versionCode) and package.json under `dir`. */
function apply(dir, version) {
  const app = path.join(dir, "app.json");
  const config = JSON.parse(fs.readFileSync(app, "utf8"));
  config.expo.version = version;
  config.expo.android = { ...config.expo.android, versionCode: versionCode(version) };
  fs.writeFileSync(app, `${JSON.stringify(config, null, 2)}\n`);

  const pkg = path.join(dir, "package.json");
  const manifest = JSON.parse(fs.readFileSync(pkg, "utf8"));
  manifest.version = version;
  fs.writeFileSync(pkg, `${JSON.stringify(manifest, null, 2)}\n`);
}

function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name);
    return i === -1 ? null : argv[i + 1];
  };
  const tag = arg("--tag");
  const tags = execFileSync("git", ["tag", "--list", "v*"], { encoding: "utf8" }).split("\n").filter(Boolean);
  let version;
  if (tag) {
    if (!parseTag(tag)) throw new Error(`"${tag}" is not a release tag like v0.1.5.`);
    version = tag.trim().slice(1);
  } else {
    version = next(tags, arg("--bump") || "patch");
  }
  const code = versionCode(version);
  if (!argv.includes("--dry-run")) apply(process.cwd(), version);
  console.log(`version ${version} (versionCode ${code})`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\nversion_code=${code}\nprevious=${previous(tags, version)}\n`);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exit(1);
  }
}

module.exports = { parseTag, latest, next, previous, versionCode, apply };
