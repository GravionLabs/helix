// Writes a release version into the Cargo workspace (#1439): `version` under [workspace.package] of
// Cargo.toml and the `tauri-plugin-helix` entry of Cargo.lock. Nothing else changes.
// Usage: node scripts/set-crate-version.mjs <version>   (or VERSION=<version> in the environment)
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const CRATE = "tauri-plugin-helix";
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/;

/** Throws unless `version` is a semantic version. */
export function assertSemver(version) {
  if (typeof version !== "string" || !SEMVER.test(version)) {
    throw new Error(`not a semantic version: ${JSON.stringify(version)}`);
  }
}

/** Replaces the first `version = "…"` line inside the section that starts at `headerRe`; throws when absent. */
function replaceInSection(text, headerRe, version, what) {
  const header = headerRe.exec(text);
  if (!header) throw new Error(`${what}: section not found`);
  const start = header.index + header[0].length;
  const rest = text.slice(start);
  const next = rest.search(/^\[/m);
  const section = next === -1 ? rest : rest.slice(0, next);
  const line = /^version\s*=\s*"[^"\n]*"/m;
  if (!line.test(section)) throw new Error(`${what}: no version line`);
  const replaced = section.replace(line, `version = "${version}"`);
  return (
    text.slice(0, start) + replaced + (next === -1 ? "" : rest.slice(next))
  );
}

/** Cargo.toml text in, Cargo.toml text out: sets `version` in `[workspace.package]`. */
export function setManifestVersion(toml, version) {
  assertSemver(version);
  return replaceInSection(
    toml,
    /^\[workspace\.package\][^\n]*\n/m,
    version,
    "Cargo.toml [workspace.package]",
  );
}

/** Cargo.lock text in, Cargo.lock text out: sets `version` of the `tauri-plugin-helix` package. */
export function setLockVersion(lock, version) {
  assertSemver(version);
  const re = new RegExp(`^\\[\\[package\\]\\]\\nname = "${CRATE}"\\n`, "m");
  return replaceInSection(lock, re, version, `Cargo.lock ${CRATE}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const version = process.argv[2] ?? process.env.VERSION;
  try {
    assertSemver(version);
    const toml = readFileSync("Cargo.toml", "utf8");
    const lock = readFileSync("Cargo.lock", "utf8");
    const newToml = setManifestVersion(toml, version);
    const newLock = setLockVersion(lock, version);
    if (newToml !== toml) writeFileSync("Cargo.toml", newToml);
    if (newLock !== lock) writeFileSync("Cargo.lock", newLock);
    console.log(`${CRATE} version ${version}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
