import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import angular from 'angular-eslint';
import { ESLint, type Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs module without types
import preset, { helixAllow } from '../../projects/lint/eslint.mjs';
// @ts-expect-error plain .mjs module without types
import { FILE_UPLOAD, HELIX_CONTROLS } from '../../projects/lint/rules/no-raw-control.mjs';

// #1213: the template part of the lint preset (ADR 0009), run through the ESLint Node API on fixtures.
const ROOT = resolve(__dirname, '../..');
const FIXTURES = 'scripts/tests/fixtures/lint-preset';
const RULE = 'helix/no-raw-control';

const linter = (...entries: Linter.Config[]) =>
  new ESLint({
    cwd: ROOT,
    overrideConfigFile: true,
    overrideConfig: [...(preset as Linter.Config[]), ...entries],
  });

async function lintFixture(file: string, ...entries: Linter.Config[]) {
  const [result] = await linter(...entries).lintFiles([`${FIXTURES}/${file}`]);
  return result.messages;
}

async function lintText(code: string) {
  const [result] = await linter().lintText(code, { filePath: join(ROOT, 'sample.html') });
  return result.messages.map((m) => m.message);
}

describe('helix/no-raw-control', () => {
  it.each([
    'button-pass.html',
    'input-pass.html',
    'textarea-pass.html',
    'select-pass.html',
    'progress-pass.html',
    'hidden-and-upload-pass.html',
  ])('passes %s', async (file) => {
    expect(await lintFixture(file)).toEqual([]);
  });

  it.each([
    ['button-fail.html', ['`hx-button`', '`hx-list-row`']],
    ['input-fail.html', ['`hx-input`', '`hx-checkbox`', '`hx-radio`', '`hx-switch`']],
    ['textarea-fail.html', ['`hx-input`']],
    ['select-fail.html', ['`<hx-select>`']],
    ['progress-fail.html', ['`<hx-progress-bar>`']],
    ['file-fail.html', ['`hx-input`']],
  ])('reports %s and names the Helix replacement', async (file, names) => {
    const messages = await lintFixture(file);
    expect(messages.map((m) => [m.ruleId, m.severity])).toEqual([[RULE, 2]]);
    for (const name of names) expect(messages[0].message).toContain(name);
  });

  it('accepts a bound directive attribute', async () => {
    expect(await lintText('<button [hx-button]="kind">Save</button>')).toEqual([]);
  });

  it('reports controls inside control flow and structural directives', async () => {
    expect(
      await lintText('@if (shown) {\n  <button>a</button>\n}\n<button *appShown>b</button>\n'),
    ).toHaveLength(2);
  });

  it('allows a file input anywhere below hx-file-upload, but no other input', async () => {
    expect(
      await lintText('<hx-file-upload><div><input type="file" /></div></hx-file-upload>'),
    ).toEqual([]);
    expect(await lintText('<hx-file-upload><input type="text" /></hx-file-upload>')).toHaveLength(
      1,
    );
  });
});

describe('helixAllow', () => {
  const reason = 'Native button until the screen moves to hx-button';

  it('exempts the files of the entry and no others', async () => {
    const entry = helixAllow({ files: [`${FIXTURES}/button-*`], rules: [RULE], reason });
    expect(await lintFixture('button-fail.html', entry)).toEqual([]);
    expect(await lintFixture('input-fail.html', entry)).toHaveLength(1);
  });

  it('takes a directory pattern', async () => {
    const entry = helixAllow({ files: [`${FIXTURES}/**`], rules: [RULE], reason });
    expect(await lintFixture('select-fail.html', entry)).toEqual([]);
  });

  it.each([undefined, '', '   '])('rejects an entry with the reason %j', (value) => {
    expect(() => helixAllow({ files: ['src/**'], rules: [RULE], reason: value })).toThrow(/reason/);
  });

  it.each(['files', 'rules'])('rejects an entry without %s', (key) => {
    const entry = { files: ['src/**'], rules: [RULE], reason };
    expect(() => helixAllow({ ...entry, [key]: [] })).toThrow(key);
    expect(() => helixAllow({ ...entry, [key]: undefined })).toThrow(key);
  });
});

describe('directive list', () => {
  const lib = join(ROOT, 'projects/ui/src/lib');
  const selectors = readdirSync(lib, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .flatMap((file) => [
      ...readFileSync(join(lib, file), 'utf8').matchAll(/\bselector:\s*'([^']+)'/g),
    ])
    .flatMap((match) => match[1].split(',').map((selector) => selector.trim()));

  const controls = Object.entries(
    HELIX_CONTROLS as Record<string, { directives?: string[]; component?: string }>,
  );

  it('covers the raw controls of ADR 0009', () => {
    expect(controls.map(([element]) => element).sort()).toEqual([
      'button',
      'input',
      'progress',
      'select',
      'textarea',
    ]);
  });

  it.each(
    controls.flatMap(([element, { directives = [] }]) =>
      directives.map((directive) => `${element}[${directive}]`),
    ),
  )('helix-ui declares the selector %s', (selector) => {
    expect(selectors).toContain(selector);
  });

  it.each([...controls.flatMap(([, { component }]) => component ?? []), FILE_UPLOAD as string])(
    'helix-ui declares the component %s',
    (component) => {
      expect(selectors).toContain(component);
    },
  );
});

// #1784: the button hierarchy of the UX style guide.
const rulesOf = (messages: Linter.LintMessage[]) => messages.map((m) => m.ruleId);

async function lintTemplate(code: string) {
  const [result] = await linter().lintText(code, { filePath: join(ROOT, 'sample.html') });
  return result.messages;
}

const button = (attributes = '') => `<button hx-button ${attributes}>a</button>`;

describe('helix/button-look', () => {
  const LOOK = 'helix/button-look';

  it.each([
    'variant="text"',
    'variant="outlined"',
    'variant="text" severity="primary"',
    'variant="outlined" severity="primary"',
    'severity="success"',
    'severity="info"',
    'severity="warn"',
    'severity="help"',
    'severity="contrast"',
    'variant="text" severity="success"',
    'variant="link" severity="warn"',
    '[variant]="kind" severity="warn"',
  ])('reports %s once and names the job table of the guide', async (attributes) => {
    const messages = await lintTemplate(button(attributes));
    expect(rulesOf(messages)).toEqual([LOOK]);
    expect(messages[0].severity).toBe(2);
    expect(messages[0].message).toContain('job table of the UX style guide');
  });

  it('reads an anchor and a bound directive attribute', async () => {
    const code =
      '<a hx-button variant="text">a</a><button [hx-button]="x" variant="text">b</button>';
    expect(rulesOf(await lintTemplate(code))).toEqual([LOOK, LOOK]);
  });

  it.each([
    '',
    'variant="filled"',
    'variant="link"',
    'severity="secondary"',
    'severity="danger"',
    'variant="text" severity="secondary"',
    'variant="outlined" severity="danger"',
  ])('passes "%s"', async (attributes) => {
    expect(await lintTemplate(button(attributes))).toEqual([]);
  });

  it.each([
    '[variant]="kind"',
    'variant="{{ kind }}"',
    'variant="text" [severity]="meaning"',
    'variant="outlined" severity="{{ meaning }}"',
    '[variant]="kind" [severity]="meaning"',
  ])('does not report the bound %s', async (attributes) => {
    expect(await lintTemplate(button(attributes))).toEqual([]);
  });

  it('leaves other elements alone', async () => {
    expect(
      await lintTemplate(
        '<hx-tag severity="success" /><hx-message severity="warn" variant="text" />',
      ),
    ).toEqual([]);
  });
});

describe('helix/one-primary-button', () => {
  const ONE = 'helix/one-primary-button';
  const P = button();
  const count = async (code: string) => {
    const messages = await lintTemplate(code);
    for (const message of messages) expect([message.ruleId, message.severity]).toEqual([ONE, 2]);
    return messages.length;
  };

  it('reports the second filled primary button of a template, and every later one', async () => {
    const messages = await lintTemplate(`${P}\n<div>\n  ${P}\n</div>\n<a hx-button>b</a>`);
    expect(messages.map((m) => [m.ruleId, m.line])).toEqual([
      [ONE, 3],
      [ONE, 5],
    ]);
    expect(messages[0].message).toContain('job table of the UX style guide');
  });

  it('counts an explicit filled and primary like the defaults', async () => {
    expect(await count(P + button('variant="filled" severity="primary"'))).toBe(1);
  });

  it.each([
    'severity="secondary"',
    'severity="danger"',
    'variant="link"',
    '[variant]="kind"',
    '[severity]="meaning"',
  ])('does not count a button with %s', async (attributes) => {
    expect(await count(P + button(attributes))).toBe(0);
  });

  it('gives a template and each hx-dialog a scope of their own', async () => {
    expect(await count(`${P}<hx-dialog>${P}</hx-dialog><hx-dialog>${P}</hx-dialog>`)).toBe(0);
    expect(await count(`<hx-dialog>${P}${P}</hx-dialog>`)).toBe(1);
  });

  it('gives each ng-template and structural directive a scope of their own', async () => {
    expect(await count(`${P}<ng-template>${P}</ng-template><ng-template>${P}</ng-template>`)).toBe(
      0,
    );
    expect(await count(`${P}<button hx-button *appShown>b</button>`)).toBe(0);
    expect(await count(`<ng-template>${P}${P}</ng-template>`)).toBe(1);
  });

  it('counts the branch of @if with the most buttons', async () => {
    expect(await count(`@if (a) {${P}} @else if (b) {${P}} @else {${P}}`)).toBe(0);
    expect(await count(`@if (a) {${P}} @else {${P}${P}}`)).toBe(1);
    expect(await count(`@if (a) {<p></p>} @else {${P}}\n${P}`)).toBe(1);
    expect(await count(`${P}@if (a) {${P}}`)).toBe(1);
  });

  it('counts the case of @switch with the most buttons', async () => {
    const cases = `@switch (a) { @case (1) {${P}} @case (2) {${P}} @default {${P}} }`;
    expect(await count(cases)).toBe(0);
    expect(await count(`@switch (a) { @case (1) {${P}} @case (2) {${P}${P}} }`)).toBe(1);
    expect(await count(`${cases}${P}`)).toBe(1);
  });

  it('counts a button in @for once, and @empty as its alternative', async () => {
    expect(await count(`@for (x of xs; track x) {${P}}`)).toBe(0);
    expect(await count(`@for (x of xs; track x) {${P}} @empty {${P}}`)).toBe(0);
    expect(await count(`@for (x of xs; track x) {${P}}${P}`)).toBe(1);
  });

  it('counts only one of the states of @defer', async () => {
    expect(await count(`@defer {${P}} @placeholder {${P}} @loading {${P}} @error {${P}}`)).toBe(0);
  });
});

describe('button rules in the preset', () => {
  const rules = ['helix/button-look', 'helix/one-primary-button'];
  const code = `${button('severity="success"')}${button()}${button()}`;
  const filePath = join(ROOT, 'sample.html');

  it('are errors that helixAllow turns off with a reason', async () => {
    expect(rulesOf(await lintTemplate(code))).toEqual(rules);
    const entry = helixAllow({ files: ['sample.html'], rules, reason: 'Gallery of all looks' });
    const [allowed] = await linter(entry).lintText(code, { filePath });
    expect(allowed.messages).toEqual([]);
    expect(() => helixAllow({ files: ['sample.html'], rules })).toThrow(/reason/);
  });

  it('run on inline templates through the processor of angular-eslint', async () => {
    const tsParser = angular.configs.tsRecommended[0].languageOptions?.parser;
    const inline = {
      files: ['**/*.ts'],
      languageOptions: { parser: tsParser },
      processor: angular.processInlineTemplates,
    } as Linter.Config;
    const source = `@Component({ template: \`${code}\` })\nexport class Sample {}\n`;
    const options = { filePath: join(ROOT, 'sample.component.ts') };
    const [result] = await linter(inline).lintText(source, options);
    expect(rulesOf(result.messages)).toEqual(rules);

    // docs/LINT.md: the allowlist names an inline template by the path of its .ts file
    const entry = helixAllow({ files: ['sample.component.ts/*.html'], rules, reason: 'Legacy' });
    const [allowed] = await linter(inline, entry).lintText(source, options);
    expect(allowed.messages).toEqual([]);
  });
});
