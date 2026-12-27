const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { plan, isDocs } = require("../release-plan");

const push = (files, message = "Change something") => plan({ event: "push", refType: "branch", files, message });

describe("isDocs", () => {
  it.each(["README.md", "docs/ROADMAP.md", "docs/img/shot.png", "notes/CHANGELOG.MD"])("counts %s as documentation", (f) => expect(isDocs(f)).toBe(true));
  it.each(["src/app/index.tsx", "app.json", "package.json", ".github/workflows/build-apk.yml", "scripts/release-plan.js", "assets/icon.png", "mydocs/readme.txt"])("counts %s as the app", (f) => expect(isDocs(f)).toBe(false));
});

describe("a push to a branch", () => {
  it("builds and publishes when the app changed", () => {
    expect(push(["src/app/(tabs)/library.tsx", "docs/ARCHITECTURE.md"])).toMatchObject({ build: true, publish: true });
    expect(push(["package.json"])).toMatchObject({ build: true, publish: true });
    expect(push([".github/workflows/build-apk.yml"])).toMatchObject({ build: true, publish: true });
  });

  it("builds and publishes nothing when only documentation changed", () => {
    expect(push(["README.md"])).toEqual({ build: false, publish: false, reason: "only documentation changed" });
    expect(push(["README.md", "docs/ROADMAP.md", "docs/API_CONTRACT.md"])).toMatchObject({ build: false, publish: false });
  });

  it("builds but does not publish when the last commit says [skip release]", () => {
    expect(push(["src/a.ts"], "Try something [skip release]")).toEqual({ build: true, publish: false, reason: "the commit says [skip release]" });
    expect(push(["src/a.ts"], "Try something [Skip Release]")).toMatchObject({ publish: false });
    expect(push(["src/a.ts"], "skip release")).toMatchObject({ publish: true }); // only the bracketed words count
  });

  it("only reads the first line of the message: talking about [skip release] in the body does not skip anything", () => {
    expect(push(["src/a.ts"], "Publish a release by itself\n\n- '[skip release]' in the last commit builds without publishing")).toMatchObject({ build: true, publish: true });
    expect(push(["src/a.ts"], "Try it [skip release]\n\nLonger text")).toMatchObject({ build: true, publish: false });
    expect(push(["src/a.ts"], "Try it [skip release]\r\nWindows line ends")).toMatchObject({ publish: false });
  });

  it("lets documentation-only win over [skip release]: nothing is built at all", () => {
    expect(push(["README.md"], "Docs [skip release]")).toMatchObject({ build: false, publish: false });
  });

  it("counts a push whose files cannot be listed as a code change", () => {
    expect(push([])).toMatchObject({ build: true, publish: true });
    expect(push(["", "  "])).toMatchObject({ build: true, publish: true });
  });
});

describe("the other ways in", () => {
  it("builds and publishes a pushed version tag, whatever the files", () => {
    expect(plan({ event: "push", refType: "tag", files: ["README.md"], message: "[skip release]" })).toMatchObject({ build: true, publish: true });
  });

  it("builds by hand, and publishes only when asked to", () => {
    expect(plan({ event: "workflow_dispatch", refType: "branch" })).toMatchObject({ build: true, publish: false });
    expect(plan({ event: "workflow_dispatch", refType: "branch", publishInput: "false" })).toMatchObject({ publish: false });
    expect(plan({ event: "workflow_dispatch", refType: "branch", publishInput: "true" })).toMatchObject({ build: true, publish: true });
    expect(plan({ event: "workflow_dispatch", refType: "branch", publishInput: true })).toMatchObject({ publish: true });
  });
});

describe("the command", () => {
  const run = (env, lines) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "plan-"));
    const files = path.join(dir, "changed.txt");
    if (lines) fs.writeFileSync(files, lines.join("\n"));
    const out = path.join(dir, "out.txt");
    const printed = execFileSync("node", [path.join(__dirname, "..", "release-plan.js")], { encoding: "utf8", env: { PATH: process.env.PATH, GITHUB_OUTPUT: out, FILES_FILE: files, ...env } });
    return { printed, out: fs.readFileSync(out, "utf8") };
  };

  it("reads the changed files and the message, and hands the answer to the workflow", () => {
    const docs = run({ EVENT_NAME: "push", REF_TYPE: "branch", MESSAGE: "Update docs" }, ["README.md", "docs/a.md"]);
    expect(docs.out).toBe("build=false\npublish=false\nreason=only documentation changed\n");
    const code = run({ EVENT_NAME: "push", REF_TYPE: "branch", MESSAGE: "Fix a bug" }, ["src/a.ts"]);
    expect(code.out).toBe("build=true\npublish=true\nreason=the app changed\n");
    expect(code.printed).toBe("build=true publish=true (the app changed)\n");
  });

  it("treats a missing file list as a code change", () => {
    expect(run({ EVENT_NAME: "push", REF_TYPE: "branch" }).out).toContain("build=true\npublish=true");
  });
});
