#!/usr/bin/env node
// Lists the app's open-source dependencies for Settings → About → Open-source licences (Phase 5.3).
// Reads the direct runtime dependencies of mobile/package.json from the installed packages and writes
// mobile/src/features/settings/licences.generated.ts.
//   node scripts/build-licences.mjs            write the list
//   node scripts/build-licences.mjs --check    exit 1 if the list is missing or stale (used by `npm run check`)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mobile = resolve(root, "mobile");
const target = resolve(mobile, "src/features/settings/licences.generated.ts");
const check = process.argv.includes("--check");

function repositoryUrl(pkg) {
  const repo =
    typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
  if (repo) {
    const github = /^(?:github:)?([\w.-]+\/[\w.-]+)$/.exec(repo);
    if (github) return `https://github.com/${github[1]}`;
    const url = repo
      .replace(/^git\+/, "")
      .replace(/^git:\/\//, "https://")
      .replace(/^ssh:\/\/git@/, "https://")
      .replace(/^git@github\.com:/, "https://github.com/")
      .replace(/\.git$/, "");
    if (url.startsWith("https://")) return url;
  }
  return typeof pkg.homepage === "string" && pkg.homepage.startsWith("https://")
    ? pkg.homepage
    : null;
}

// A package without a `license` field: read its licence file's heading ("MIT License" → MIT).
function licenceFromFile(dir) {
  const file = readdirSync(dir).find((name) => /^licen[cs]e/i.test(name));
  if (!file) return null;
  const heading = readFileSync(resolve(dir, file), "utf8")
    .trim()
    .split("\n")[0];
  return /^MIT\b/.test(heading) ? "MIT" : null;
}

const { dependencies } = JSON.parse(
  readFileSync(resolve(mobile, "package.json"), "utf8"),
);
const entries = Object.keys(dependencies)
  .sort()
  .map((name) => {
    const file = resolve(mobile, "node_modules", name, "package.json");
    if (!existsSync(file)) {
      console.error(`Not installed: ${name}. Run \`npm install\` in mobile/.`);
      process.exit(1);
    }
    const pkg = JSON.parse(readFileSync(file, "utf8"));
    const licence =
      (typeof pkg.license === "string" ? pkg.license : pkg.license?.type) ??
      licenceFromFile(dirname(file)) ??
      "See the package";
    return { name, version: pkg.version, licence, url: repositoryUrl(pkg) };
  });

const source =
  "// GENERATED FILE — do not edit. Source: the installed packages listed in mobile/package.json.\n" +
  "// Regenerate with `npm run licences` in mobile/.\n\n" +
  "export type Licence = { name: string; version: string; licence: string; url: string | null }\n\n" +
  `export const licences: Licence[] = ${JSON.stringify(entries, null, 2)}\n`;

// Formatted with the app's own Prettier settings, so `npm run format:check` accepts the file as written.
const prettier = createRequire(resolve(mobile, "package.json"))("prettier");
const options = await prettier.resolveConfig(target);
const expected = await prettier.format(source, {
  ...options,
  filepath: target,
});

if (check) {
  const current = existsSync(target) ? readFileSync(target, "utf8") : null;
  if (current !== expected) {
    console.error(
      `Licence list is ${current === null ? "missing" : "stale"}: ${target}`,
    );
    console.error("Run `npm run licences` in mobile/.");
    process.exit(1);
  }
  console.log("Licence list is up to date.");
} else {
  writeFileSync(target, expected);
  console.log(`Wrote ${target} (${entries.length} packages)`);
}
