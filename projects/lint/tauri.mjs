// The Tauri config check of the Helix lint preset: the settings docs/HELIX-DESKTOP.md asks for.
// Plain ESM, Node built-ins only: the entry imports neither eslint nor stylelint.

/** Minimum width of the main window, equal to `HX_WINDOW_MIN_WIDTH` of `projects/app/src/lib/window.ts`. */
export const MIN_WINDOW_WIDTH = 720;
/** Minimum height of the main window, equal to `HX_WINDOW_MIN_HEIGHT` of `projects/app/src/lib/window.ts`. */
export const MIN_WINDOW_HEIGHT = 480;

/** The rule ids of the check. */
export const TAURI_RULES = [
  "tauri/csp",
  "tauri/style-src",
  "tauri/window-min-size",
];

/**
 * @typedef {{ rule: string, key: string, message: string }} TauriFinding
 */

const isSet = (value) => value !== undefined && value !== null;

/**
 * Validates the allow entries: a known rule id and a non-empty reason, as `assertAllowEntry` of `allow.mjs` does for the presets.
 *
 * @param {{ rule?: unknown, reason?: unknown }[]} allow
 */
export function assertTauriAllow(allow) {
  for (const entry of allow) {
    const rule = entry?.rule;
    const reason = entry?.reason;
    if (typeof rule !== "string" || !TAURI_RULES.includes(rule)) {
      throw new Error(
        `tauri allow: unknown rule \`${String(rule)}\`; use one of ${TAURI_RULES.join(", ")}.`,
      );
    }
    if (typeof reason !== "string" || reason.trim() === "") {
      throw new Error(
        `tauri allow: every allow entry needs a \`reason\` (${rule}).`,
      );
    }
  }
}

/**
 * Checks a parsed `tauri.conf.json`.
 *
 * @param {unknown} config
 * @param {{ allow?: { rule: string, reason: string }[] }} [options] `allow` turns off whole rules, each with a reason
 * @returns {TauriFinding[]}
 */
export function checkTauriConfig(config, { allow = [] } = {}) {
  assertTauriAllow(allow);
  const off = new Set(allow.map((entry) => entry.rule));
  return checkAll(config).filter((finding) => !off.has(finding.rule));
}

/** @returns {TauriFinding[]} */
function checkAll(config) {
  /** @type {TauriFinding[]} */
  const findings = [];
  const app = /** @type {any} */ (config)?.app;
  const security = app?.security;

  for (const name of ["csp", "devCsp"]) {
    if (!isSet(security?.[name])) {
      findings.push({
        rule: "tauri/csp",
        key: `app.security.${name}`,
        message: `\`app.security.${name}\` is ${security?.[name] === null ? "null" : "missing"}; set a policy.`,
      });
    }
  }

  const disabled = security?.dangerousDisableAssetCspModification;
  if (!Array.isArray(disabled) || !disabled.includes("style-src")) {
    findings.push({
      rule: "tauri/style-src",
      key: "app.security.dangerousDisableAssetCspModification",
      message:
        '`app.security.dangerousDisableAssetCspModification` must be a list that holds "style-src".',
    });
  }

  const windows = Array.isArray(app?.windows) ? app.windows : [];
  const index = windows.findIndex(
    (w) => w && (w.label === undefined || w.label === "main"),
  );
  if (index < 0) {
    findings.push({
      rule: "tauri/window-min-size",
      key: "app.windows",
      message:
        '`app.windows` has no main window (label "main" or without a label).',
    });
  } else {
    for (const [name, min] of [
      ["minWidth", MIN_WINDOW_WIDTH],
      ["minHeight", MIN_WINDOW_HEIGHT],
    ]) {
      const value = windows[index][name];
      if (typeof value !== "number" || !(value >= min)) {
        findings.push({
          rule: "tauri/window-min-size",
          key: `app.windows[${index}].${name}`,
          message: `\`app.windows[${index}].${name}\` is ${value === undefined ? "missing" : value}; the minimum is ${min}.`,
        });
      }
    }
  }
  return findings;
}

const isObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Applies one patch over a target like JSON Merge Patch (RFC 7396): objects merge key by key,
 * an array or a scalar replaces the value, `null` removes the key. Neither input is changed.
 */
function mergePatch(target, patch) {
  if (!isObject(patch)) return structuredClone(patch);
  const result = isObject(target) ? structuredClone(target) : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}

/**
 * Merges the variants over the base in the given order, as `tauri build --config` does.
 *
 * @param {unknown} base the parsed `tauri.conf.json`
 * @param {...unknown} variants the parsed variant files
 * @returns {unknown} the merged config
 */
export function mergeTauriConfig(base, ...variants) {
  return variants.reduce(
    (merged, variant) => mergePatch(merged, variant),
    base,
  );
}

/**
 * Names the config a finding's value comes from: the last one that sets the key (or removes it,
 * or replaces a value above it).
 *
 * @param {string} key a finding key such as `app.windows[0].minWidth`
 * @param {unknown[]} configs the parsed files in merge order, base first
 * @returns {number} the index in `configs`; 0 when no file touches the key
 */
export function tauriFindingSource(key, configs) {
  const path = key.split(/[.[\]]+/).filter(Boolean);
  for (let i = configs.length - 1; i > 0; i--) {
    let node = configs[i];
    let touched = true;
    for (const segment of path) {
      if (!isObject(node) && !Array.isArray(node)) break; // a scalar or null replaced it
      if (!(segment in Object(node))) {
        touched = false;
        break;
      }
      node = node[segment];
      if (Array.isArray(node)) break; // an array replaces the base value as a whole
    }
    if (touched) return i;
  }
  return 0;
}
