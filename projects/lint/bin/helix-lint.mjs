#!/usr/bin/env node
// helix-lint tauri [file [variant...]]: checks a Tauri config, with the variants merged over it in order. Exit 0 without a finding, 1 with findings, 2 on a usage or file error.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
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
export function run(argv, { err = (line) => console.error(line) } = {}) {
  const [command, ...rest] = argv;
  if (command !== "tauri") {
    err(
      `helix-lint: unknown command ${command === undefined ? "(none)" : `"${command}"`}; use \`helix-lint tauri [file]\`.`,
    );
    return 2;
  }
  const files = rest.length > 0 ? rest : [DEFAULT_FILE];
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
  const findings = checkTauriConfig(mergeTauriConfig(...configs));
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
