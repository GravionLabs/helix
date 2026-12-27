import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { type ApiClass, apiClasses } from './helpers/component-api';

const ROOT = resolve(__dirname, '../..');
const DOCS = join(ROOT, 'docs/components');

const ENTRIES: Record<string, string> = {
  '@gravionlabs/helix-ui': 'projects/ui/src/public-api.ts',
  '@gravionlabs/helix-ui/chart': 'projects/ui/chart/public_api.ts',
  '@gravionlabs/helix-ui/testing': 'projects/ui/testing/public_api.ts',
  '@gravionlabs/helix-ui/validators': 'projects/ui/validators/public_api.ts',
  '@gravionlabs/helix-code': 'projects/code/src/public-api.ts',
  '@gravionlabs/helix-code/git': 'projects/code/git/src/public-api.ts',
};

/**
 * The page of every exported component or directive that has inputs or outputs. The first class of a page owns
 * the tables that name no other class; the table of another class is under a heading (or has a header row) with
 * its selector or class name in backticks.
 */
const PAGES: Record<string, string[]> = {
  accordion: ['HxAccordion', 'HxAccordionPanel'],
  'auto-complete': ['HxAutoComplete'],
  avatar: ['HxAvatar', 'HxAvatarGroup'],
  badge: ['HxBadge', 'HxOverlayBadge'],
  breadcrumb: ['HxBreadcrumb'],
  button: ['HxButton'],
  'button-group': ['HxButtonGroup'],
  card: ['HxCard'],
  carousel: ['HxCarousel'],
  'changed-files': ['HxChangedFiles'],
  chart: ['HxChart'],
  chip: ['HxChip'],
  'chips-input': ['HxChipsInput'],
  'code-editor': ['HxCodeEditor'],
  'commit-graph': ['HxCommitGraph'],
  'conflict-merge': ['HxConflictMerge'],
  'data-table': ['HxDataTable', 'HxCell', 'HxColumnHeader'],
  'date-picker': ['HxDatePicker'],
  'date-range-quick-select': ['HxDateRangeQuickSelect'],
  'date-time-picker': ['HxDateTimePicker'],
  'date-time-range-picker': ['HxDateTimeRangePicker'],
  dialog: ['HxDialog'],
  'empty-state': ['HxEmptyState'],
  'environment-badge': ['HxEnvironmentBadge'],
  'page-header': ['HxPageHeader'],
  'stat-card': ['HxStatCard'],
  'diff-view': ['HxDiffView'],
  divider: ['HxDivider'],
  drawer: ['HxDrawer'],
  fieldset: ['HxFieldset'],
  'file-upload': ['HxFileUpload'],
  'float-label': ['HxFloatLabel'],
  'form-controls': ['HxInput', 'HxCheckbox', 'HxRadio'],
  'form-field': ['HxField'],
  galleria: ['HxGalleria'],
  'icon-field': ['HxIconField'],
  image: ['HxImage'],
  'input-number': ['HxInputNumber'],
  kbd: ['HxKbd'],
  'list-row': ['HxList', 'HxListRow'],
  listbox: ['HxListbox'],
  menu: ['HxMenu'],
  menubar: ['HxMenubar'],
  message: ['HxMessage'],
  'multi-select': ['HxMultiSelect'],
  paginator: ['HxPaginator'],
  panel: ['HxPanel'],
  password: ['HxPassword'],
  popover: ['HxPopover'],
  progress: ['HxProgressBar', 'HxProgressSpinner'],
  'quick-pick': ['HxQuickPick'],
  rating: ['HxRating'],
  select: ['HxSelect'],
  'select-button': ['HxSelectButton'],
  'shortcut-recorder': ['HxShortcutRecorder'],
  skeleton: ['HxSkeleton'],
  slider: ['HxSlider'],
  'split-button': ['HxSplitButton'],
  splitter: ['HxSplitter'],
  stepper: ['HxStepper', 'HxStep', 'HxStepPanel'],
  'tab-bar': ['HxTabBar'],
  table: ['HxTable'],
  tabs: ['HxTabs', 'HxTab', 'HxTabPanel'],
  tag: ['HxTag'],
  'time-picker': ['HxTimePicker'],
  timeline: ['HxTimeline'],
  toast: ['HxToast', 'HxToastItem'],
  'toggle-button': ['HxToggleButton'],
  tooltip: ['HxTooltip'],
  tree: ['HxTree'],
};

/** The names an entry point exports. */
function exportsOf(file: string): string[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  return source.statements.flatMap((statement) => {
    if (ts.isExportDeclaration(statement)) {
      const clause = statement.exportClause;
      if (clause && ts.isNamedExports(clause)) return clause.elements.map((e) => e.name.text);
      const from = (statement.moduleSpecifier as ts.StringLiteral).text;
      return exportsOf(join(dirname(file), `${from}.ts`));
    }
    const flags = ts.getCombinedModifierFlags(statement as ts.Declaration);
    if (!(flags & ts.ModifierFlags.Export)) return [];
    if (ts.isVariableStatement(statement))
      return statement.declarationList.declarations.map((d) => d.name.getText());
    const name = (statement as ts.DeclarationStatement).name;
    return name ? [name.getText()] : [];
  });
}

interface Table {
  /** The nearest heading above the table and its header row. */
  context: string;
  /** The binding names in the first column. */
  names: string[];
}

/** The Markdown tables of a page, outside code blocks. */
function tables(markdown: string): Table[] {
  const result: Table[] = [];
  let heading = '';
  let table: Table | null = null;
  for (const line of markdown.replace(/^```.*?^```/gms, '').split('\n')) {
    if (line.startsWith('#')) heading = line;
    if (!line.startsWith('|')) {
      table = null;
      continue;
    }
    if (!table) {
      table = { context: `${heading}\n${line}`, names: [] };
      result.push(table);
      continue;
    }
    const cell = line.split(/(?<!\\)\|/)[1];
    for (const [, code] of cell.matchAll(/`([^`]+)`/g))
      table.names.push(code.replace(/^[[(]+|[\])]+$/g, ''));
  }
  return result;
}

/** `HxTab` or `` `hx-tab` ``, but not `HxTabPanel` or `` `hx-tab-panel` ``. */
function mentions(text: string, api: ApiClass): boolean {
  const selector = /hx[\w-]*/i.exec(api.selector)![0];
  return new RegExp(`\`<?\\[?(${api.name}|${selector})(?![\\w-])`).test(text);
}

/** `page: Class.name` for every binding that no table of its class lists. */
function missing(page: string, markdown: string, classes: ApiClass[]): string[] {
  return classes.flatMap((api, index) => {
    const names = new Set(
      tables(markdown)
        .filter(
          (t) =>
            mentions(t.context, api) ||
            (index === 0 && !classes.some((other) => mentions(t.context, other))),
        )
        .flatMap((t) => t.names),
    );
    return api.members
      .filter((m) => !names.has(m.name))
      .map((m) => `${page}: ${api.name}.${m.name}`);
  });
}

const exported = new Map(
  Object.entries(ENTRIES).map(([entry, file]) => [entry, new Set(exportsOf(join(ROOT, file)))]),
);
const classes = new Map(
  ['projects/ui/src', 'projects/ui/chart', 'projects/code/src', 'projects/code/git/src']
    .flatMap((folder) => apiClasses(join(ROOT, folder)))
    .filter((c) => [...exported.values()].some((names) => names.has(c.name)))
    .map((c) => [c.name, c]),
);
const pages = readdirSync(DOCS).filter((f) => f.endsWith('.md'));
const read = (page: string) => readFileSync(join(DOCS, `${page}.md`), 'utf8');
const classesOf = (page: string) => PAGES[page].map((name) => classes.get(name)!);

describe('component pages: import', () => {
  it.each(pages)('%s imports what the package exports, before the first section', (file) => {
    const markdown = readFileSync(join(DOCS, file), 'utf8');
    const imports = [
      ...markdown.matchAll(/^import \{([^}]*)\} from '(@gravionlabs\/helix-[^']+)';/gm),
    ];
    expect(imports.length, 'no import of a helix package').toBeGreaterThan(0);
    for (const [, list, entry] of imports) {
      const names = list
        .split(',')
        .map((n) => n.replace(/^\s*type\s+/, '').trim())
        .filter(Boolean);
      expect(
        names.filter((n) => !exported.get(entry)?.has(n)),
        `not in ${entry}`,
      ).toEqual([]);
    }
    // testing.md starts with a section heading.
    const section = markdown.indexOf('\n## ');
    const limit = section < 0 || file === 'testing.md' ? markdown.length : section;
    expect(imports[0].index, 'import below the first section').toBeLessThan(limit);
  });
});

describe('component pages: inputs and outputs', () => {
  it('every exported component with inputs or outputs has a page', () => {
    const listed = Object.values(PAGES).flat();
    const withApi = [...classes.values()].filter((c) => c.members.length).map((c) => c.name);
    expect(listed.toSorted()).toEqual(withApi.toSorted());
    for (const page of Object.keys(PAGES))
      expect(existsSync(join(DOCS, `${page}.md`)), page).toBe(true);
  });

  it('every input and output is in a table of its page', () => {
    expect(Object.keys(PAGES).flatMap((p) => missing(p, read(p), classesOf(p)))).toEqual([]);
  });

  it('reports an input whose row is removed from a page', () => {
    const without = read('select').replace(/^\| `placeholder`.*\n/m, '');
    expect(missing('select', without, classesOf('select'))).toEqual([
      'select: HxSelect.placeholder',
    ]);
  });

  it('does not count the table of another class on the same page', () => {
    const without = read('tabs').replace(/^## `hx-tab`$.*?(?=^## )/ms, '');
    expect(missing('tabs', without, classesOf('tabs'))).toContain('tabs: HxTab.value');
  });
});
