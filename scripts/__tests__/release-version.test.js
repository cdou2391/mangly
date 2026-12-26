const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { parseTag, latest, next, previous, versionCode, apply } = require("../release-version");

const SCRIPT = path.join(__dirname, "..", "release-version.js");

describe("parseTag", () => {
  it("reads vX.Y.Z", () => {
    expect(parseTag("v0.1.4")).toEqual([0, 1, 4]);
    expect(parseTag("v12.0.103")).toEqual([12, 0, 103]);
  });

  it.each(["0.1.4", "v1", "v1.2", "v1.2.3-rc.1", "v1.2.3.4", "vx.y.z", "latest", ""])("ignores %j", (tag) => {
    expect(parseTag(tag)).toBeNull();
  });
});

describe("next", () => {
  it("is the patch after the latest tag", () => {
    expect(next(["v0.1.0", "v0.1.1", "v0.1.4"])).toBe("0.1.5");
  });

  it("compares numbers, not text: v0.1.10 is after v0.1.9", () => {
    expect(latest(["v0.1.9", "v0.1.10", "v0.1.2"])).toEqual([0, 1, 10]);
    expect(next(["v0.1.9", "v0.1.10", "v0.1.2"])).toBe("0.1.11");
  });

  it("does not depend on the order the tags come in", () => {
    expect(next(["v0.1.4", "v0.1.0", "v0.1.3"])).toBe("0.1.5");
    expect(next(["v0.2.0", "v0.1.9"])).toBe("0.2.1");
  });

  it("bumps the minor or the major when asked, resetting what follows", () => {
    expect(next(["v0.1.4"], "minor")).toBe("0.2.0");
    expect(next(["v0.1.4"], "major")).toBe("1.0.0");
    expect(next(["v1.4.9"], "minor")).toBe("1.5.0");
  });

  it("skips tags that are not releases", () => {
    expect(next(["v0.1.4", "v0.9.0-rc.1", "nightly", "v2"])).toBe("0.1.5");
  });

  it("starts at 0.1.0 when there is no release tag yet", () => {
    expect(next([])).toBe("0.1.0");
    expect(next(["nightly"])).toBe("0.1.0");
  });

  it("rejects a bump it does not know", () => {
    expect(() => next(["v0.1.4"], "huge")).toThrow(/Unknown bump/);
  });
});

describe("previous", () => {
  it("is the release tag just below the version", () => {
    expect(previous(["v0.1.3", "v0.1.4"], "0.1.5")).toBe("v0.1.4");
    expect(previous(["v0.1.9", "v0.1.10", "v0.1.2"], "0.1.11")).toBe("v0.1.10");
    expect(previous(["v0.1.3", "v0.1.4", "v0.2.0"], "0.1.4")).toBe("v0.1.3"); // a tag built again looks back, not forward
  });

  it("skips tags that are not releases, and is empty when there is nothing below", () => {
    expect(previous(["v0.1.4", "nightly", "v0.2.0-rc.1"], "0.1.5")).toBe("v0.1.4");
    expect(previous([], "0.1.0")).toBe("");
    expect(previous(["v0.1.0"], "0.1.0")).toBe("");
  });
});

describe("versionCode", () => {
  it("rises with the version", () => {
    expect(versionCode("0.1.5")).toBe(105);
    expect(versionCode("0.1.4")).toBeLessThan(versionCode("0.1.5"));
    expect(versionCode("0.2.0")).toBeGreaterThan(versionCode("0.1.99"));
    expect(versionCode("1.0.0")).toBeGreaterThan(versionCode("0.99.99"));
    expect(versionCode("1.2.3")).toBe(10203);
  });

  it("refuses a version that would not fit", () => {
    expect(() => versionCode("0.100.0")).toThrow(/under 100/);
    expect(() => versionCode("0.1.100")).toThrow(/under 100/);
    expect(() => versionCode("0.1")).toThrow(/x\.y\.z/);
  });
});

describe("apply", () => {
  const project = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "version-"));
    fs.writeFileSync(path.join(dir, "app.json"), JSON.stringify({ expo: { name: "MangaPulse", version: "0.1.0", android: { package: "com.example.app", allowBackup: false } } }));
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "mangly", version: "0.1.0", scripts: { check: "x" } }));
    return dir;
  };
  const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));

  it("writes the version and versionCode, and leaves everything else as it was", () => {
    const dir = project();
    apply(dir, "0.1.5");
    expect(read(dir, "app.json")).toEqual({ expo: { name: "MangaPulse", version: "0.1.5", android: { package: "com.example.app", allowBackup: false, versionCode: 105 } } });
    expect(read(dir, "package.json")).toEqual({ name: "mangly", version: "0.1.5", scripts: { check: "x" } });
  });

  it("works when the app has no android section yet", () => {
    const dir = project();
    fs.writeFileSync(path.join(dir, "app.json"), JSON.stringify({ expo: { name: "x" } }));
    apply(dir, "0.2.0");
    expect(read(dir, "app.json").expo).toEqual({ name: "x", version: "0.2.0", android: { versionCode: 200 } });
  });
});

describe("the command", () => {
  const repo = (tags) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "version-repo-"));
    const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
    git("init", "-q");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--allow-empty", "-m", "start");
    for (const tag of tags) git("tag", tag);
    fs.writeFileSync(path.join(dir, "app.json"), JSON.stringify({ expo: { version: "0.1.0" } }));
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ version: "0.1.0" }));
    return dir;
  };
  const run = (dir, ...args) => execFileSync("node", [SCRIPT, ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } });

  it("builds the next patch after the latest tag and writes it", () => {
    const dir = repo(["v0.1.3", "v0.1.4"]);
    expect(run(dir)).toBe("version 0.1.5 (versionCode 105)\n");
    expect(JSON.parse(fs.readFileSync(path.join(dir, "app.json"), "utf8")).expo.version).toBe("0.1.5");
    expect(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version).toBe("0.1.5");
  });

  it("builds a tag as it is named, and a bump when asked", () => {
    expect(run(repo(["v0.1.4"]), "--tag", "v0.3.0")).toBe("version 0.3.0 (versionCode 300)\n");
    expect(run(repo(["v0.1.4"]), "--bump", "minor")).toBe("version 0.2.0 (versionCode 200)\n");
  });

  it("prints without writing on a dry run", () => {
    const dir = repo(["v0.1.4"]);
    expect(run(dir, "--dry-run")).toBe("version 0.1.5 (versionCode 105)\n");
    expect(JSON.parse(fs.readFileSync(path.join(dir, "app.json"), "utf8")).expo.version).toBe("0.1.0");
  });

  it("hands the version to the workflow through GITHUB_OUTPUT", () => {
    const dir = repo(["v0.1.4"]);
    const out = path.join(dir, "out.txt");
    execFileSync("node", [SCRIPT, "--dry-run"], { cwd: dir, env: { ...process.env, GITHUB_OUTPUT: out } });
    expect(fs.readFileSync(out, "utf8")).toBe("version=0.1.5\nversion_code=105\nprevious=v0.1.4\n");
  });

  it("fails clearly on a tag that is not a release", () => {
    expect(() => run(repo([]), "--tag", "v1.0.0-rc.1")).toThrow(/not a release tag/);
  });
});
