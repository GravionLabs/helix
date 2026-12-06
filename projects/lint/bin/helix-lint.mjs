#!/usr/bin/env node
// helix-lint tauri [--allow <rule>=<reason>]... [file [variant...]]: checks a Tauri config, with the variants merged over it in order. Exit 0 without a finding, 1 with findings, 2 on a usage or file error.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  assertTauriAllow,
  checkTauriConfig,
  mergeTauriConfig,
  tauriFindingSource,
} from "../tauri.mjs";

const DEFAULT_FILE = "src-tauri/tauri.conf.json";

/**
 * Runs the command.
 *
 * @param {string[]} argv the arguments after `node helix-lint.mjs`
 * @param {{ out?: (line: string) => void, err?: (line: string) => void }} [io]
 * @returns {number} the exit code
 */
export function run(
  argv,
  {
    out = (line) => console.log(line),
    err = (line) => console.error(line),
  } = {},
) {
  const [command, ...rest] = argv;
  if (command !== "tauri") {
    err(
      `helix-lint: unknown command ${command === undefined ? "(none)" : `"${command}"`}; use \`helix-lint tauri [file]\`.`,
    );
    return 2;
  }
  const allow = [];
  const args = [];
  for (let i = 0; i < rest.length; i++) {
    let value;
    if (rest[i] === "--allow") value = rest[++i] ?? "";
    else if (rest[i].startsWith("--allow=")) value = rest[i].slice(8);
    else {
      args.push(rest[i]);
      continue;
    }
    const at = value.indexOf("=");
    allow.push({
      rule: at < 0 ? value : value.slice(0, at),
      reason: at < 0 ? "" : value.slice(at + 1),
    });
  }
  try {
    assertTauriAllow(allow);
  } catch (error) {
    const entry = allow.find((e) => {
      try {
        assertTauriAllow([e]);
        return false;
      } catch {
        return true;
      }
    });
    err(
      `helix-lint: --allow ${entry?.rule ?? ""}${entry?.reason ? `=${entry.reason}` : ""}: ${error instanceof Error ? error.message : error}`,
    );
    return 2;
  }
  const files = args.length > 0 ? args : [DEFAULT_FILE];
  const configs = [];
  for (const file of files) {
    try {
      configs.push(JSON.parse(readFileSync(file, "utf8")));
    } catch (error) {
      err(
        `${file}: cannot read as JSON: ${error instanceof Error ? error.message : error}`,
      );
      return 2;
    }
  }
  for (const { rule, reason } of allow)
    out(`helix-lint: ${rule} turned off: ${reason}`);
  const findings = checkTauriConfig(mergeTauriConfig(...configs), { allow });
  for (const { rule, key, message } of findings)
    err(
      `${files[tauriFindingSource(key, configs)]}: ${rule}: ${key}: ${message}`,
    );
  return findings.length > 0 ? 1 : 0;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = run(process.argv.slice(2));
}
