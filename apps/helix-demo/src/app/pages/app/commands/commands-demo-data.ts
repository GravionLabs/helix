import type { HxQuickPickItem } from '@gravionlabs/helix-ui';

/** The conditions the switches of the page flip. */
export type DemoCondition = 'changes' | 'canPublish' | 'released' | 'many';

/** The switches: each one is the condition of some commands. */
export const SWITCHES: readonly { readonly key: DemoCondition; readonly label: string }[] = [
  { key: 'changes', label: 'The file has changes' },
  { key: 'canPublish', label: 'Publish is available' },
  { key: 'released', label: 'A release exists' },
  { key: 'many', label: 'Many commands' },
];

/** The commands of the switch "Many commands": enough that the list of the palette scrolls. */
export const MANY_COMMANDS = Array.from({ length: 40 }, (_, i) => ({
  id: `demo.recent-file-${i + 1}`,
  title: `Open recent file ${i + 1}`,
  group: i < 20 ? 'Recent files' : 'Older files',
  icon: 'pi pi-file',
}));

/** A command of the page before it gets its `run` and `enabled` functions. */
export interface DemoCommand {
  readonly id: string;
  readonly title: string;
  readonly group: 'File' | 'Release' | 'View';
  readonly icon: string;
  /** For a command with a condition: what it needs, shown as the reason while it is disabled. */
  readonly detail: string;
  readonly shortcut: string;
  readonly needs?: DemoCondition;
}

export const COMMANDS: readonly DemoCommand[] = [
  {
    id: 'demo.new',
    title: 'New file',
    group: 'File',
    icon: 'pi pi-file',
    detail: 'Starts an empty file',
    shortcut: 'Mod+N',
  },
  {
    id: 'demo.save',
    title: 'Save file',
    group: 'File',
    icon: 'pi pi-save',
    detail: 'Needs unsaved changes',
    shortcut: 'Mod+S',
    needs: 'changes',
  },
  {
    id: 'demo.discard',
    title: 'Discard changes',
    group: 'File',
    icon: 'pi pi-undo',
    detail: 'Needs unsaved changes',
    shortcut: 'Mod+Shift+D',
    needs: 'changes',
  },
  {
    id: 'demo.publish',
    title: 'Publish',
    group: 'Release',
    icon: 'pi pi-send',
    detail: 'Needs the right to release',
    shortcut: 'Mod+Shift+U',
    needs: 'canPublish',
  },
  {
    id: 'demo.tag',
    title: 'Create tag',
    group: 'Release',
    icon: 'pi pi-tag',
    detail: 'Names the current state',
    shortcut: 'Mod+Shift+T',
  },
  {
    id: 'demo.rollback',
    title: 'Roll back',
    group: 'Release',
    icon: 'pi pi-history',
    detail: 'Needs an earlier release',
    shortcut: 'Mod+Shift+B',
    needs: 'released',
  },
  {
    id: 'demo.notes',
    title: 'Show release notes',
    group: 'Release',
    icon: 'pi pi-list',
    detail: 'Needs an earlier release',
    shortcut: 'Mod+Shift+L',
    needs: 'released',
  },
  {
    id: 'demo.sidebar',
    title: 'Toggle sidebar',
    group: 'View',
    icon: 'pi pi-bars',
    detail: 'Shows or hides the sidebar',
    shortcut: 'Mod+B',
  },
  {
    id: 'demo.zoom',
    title: 'Zoom in',
    group: 'View',
    icon: 'pi pi-search-plus',
    detail: 'Enlarges the text',
    shortcut: 'Mod+Shift+Z',
  },
  {
    id: 'demo.palette',
    title: 'Open the palette',
    group: 'View',
    icon: 'pi pi-search',
    detail: 'Lists all commands',
    shortcut: 'Mod+Shift+P',
  },
];

/** The headings the mode `#` lists. */
export const HEADINGS: readonly HxQuickPickItem[] = [
  'Introduction',
  'Installation',
  'Commands',
  'Palette modes',
  'Recently used',
].map((label) => ({ id: label, label }));

/** The people the mode `@` loads. */
export const PEOPLE: readonly HxQuickPickItem[] = [
  { id: 'ada', label: 'Ada Lovelace', detail: 'Engineering' },
  { id: 'alan', label: 'Alan Turing', detail: 'Research' },
  { id: 'grace', label: 'Grace Hopper', detail: 'Platform' },
  { id: 'katherine', label: 'Katherine Johnson', detail: 'Data' },
  { id: 'margaret', label: 'Margaret Hamilton', detail: 'Quality' },
];

/** How long the simulated request for the people takes, in milliseconds. */
export const PEOPLE_DELAY = 300;

/** The entries of the mode `?`. */
export const HELP: readonly HxQuickPickItem[] = [
  { id: 'search', label: 'Search commands', detail: 'Type without a prefix' },
  { id: 'headings', label: 'Go to a heading', detail: 'Start with #' },
  { id: 'people', label: 'Find a person', detail: 'Start with @' },
  { id: 'move', label: 'Move in the list', detail: 'Arrow up and arrow down' },
  { id: 'run', label: 'Run the row', detail: 'Enter or a click' },
  { id: 'close', label: 'Close the palette', detail: 'Escape or a click outside' },
];

/**
 * The ranking of the mode `?` (`filter: false`): entries with the text in their label first, then those with it in
 * their detail only.
 */
export function rankHelp(text: string): readonly HxQuickPickItem[] {
  const needle = text.trim().toLowerCase();
  const inLabel = HELP.filter((h) => h.label.toLowerCase().includes(needle));
  const inDetail = HELP.filter(
    (h) => !inLabel.includes(h) && h.detail?.toLowerCase().includes(needle),
  );
  return [...inLabel, ...inDetail];
}

/** The sample of the option `commandPrefix`, for the app configuration. */
export const PREFIX_SAMPLE = `import { type ApplicationConfig } from '@angular/core';
import { provideHxCommandPalette } from '@gravionlabs/helix-app';

export const appConfig: ApplicationConfig = {
  // the commands are listed for '>', so a mode of the app can take the empty prefix
  providers: [provideHxCommandPalette({ commandPrefix: '>' })],
};`;
