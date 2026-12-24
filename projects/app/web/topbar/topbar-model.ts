import type { TemplateRef } from '@angular/core';

/** Built-in actions of the topbar. */
export type HxTopbarBuiltInAction = 'search' | 'darkMode' | 'configurator' | 'alerts';

/** An app-defined action: the template is rendered as is in the chosen zone. */
export interface HxTopbarCustomAction {
  id: string;
  template: TemplateRef<unknown>;
}

export type HxTopbarActionPosition = 'start' | 'center' | 'end';

/** One entry of the topbar action list. */
export interface HxTopbarActionConfig {
  action: HxTopbarBuiltInAction | HxTopbarCustomAction;
  /** Zone of the topbar. Default `end`. */
  position?: HxTopbarActionPosition;
  /** Sort key within a position (ascending); entries with equal or no order keep list order. */
  order?: number;
  /** Hide the entry without removing it from the list. */
  hidden?: boolean;
}

/** The default toolbar: search in the center, dark mode, configurator and alerts at the end. */
export const HX_DEFAULT_TOPBAR_ACTIONS: readonly HxTopbarActionConfig[] = [
  { action: 'search', position: 'center', order: 0 },
  { action: 'darkMode', position: 'end', order: 10 },
  { action: 'configurator', position: 'end', order: 20 },
  { action: 'alerts', position: 'end', order: 30 },
];

/** Identity of an entry: the built-in id or the id of the custom action. */
export function hxTopbarActionId(entry: HxTopbarActionConfig): string {
  return typeof entry.action === 'string' ? entry.action : entry.action.id;
}

/**
 * Changes single entries of a list without rebuilding it. An override replaces the fields it sets
 * on the entry with the same action id; an override without a match is appended.
 */
export function defineTopbarActions(
  defaults: readonly HxTopbarActionConfig[],
  overrides: readonly HxTopbarActionConfig[] = [],
): HxTopbarActionConfig[] {
  const result = defaults.map((entry) => ({ ...entry }));
  for (const override of overrides) {
    const id = hxTopbarActionId(override);
    const index = result.findIndex((entry) => hxTopbarActionId(entry) === id);
    if (index === -1) result.push({ ...override });
    else result[index] = { ...result[index], ...override };
  }
  return result;
}
