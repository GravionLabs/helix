import type { TemplateRef } from '@angular/core';
import type { HxButtonSeverity } from '@gravionlabs/helix-ui';

/*
 * The model of the settings view (ADR 0014): groups, pages, sections and items. The app owns every value and
 * its storage; an item reads and writes it through closures over signals.
 */

/** A group of the settings tree. */
export interface HxSettingsGroup {
  readonly id: string;
  readonly title: string;
  /** Groups are listed by this number (default 100), then by title. */
  readonly order?: number;
}

/** A registered group together with its pages, both in their listed order. */
export interface HxSettingsGroupWithPages extends HxSettingsGroup {
  readonly pages: readonly HxSettingsPage[];
}

/** One page of a group. */
export interface HxSettingsPage {
  readonly id: string;
  /** The id of the group the page belongs to. */
  readonly group: string;
  readonly title: string;
  /** Pages are listed by this number (default 100), then by title. */
  readonly order?: number;
  /** The page uses the full width of the view, for example for a table or an editor. */
  readonly wide?: boolean;
  /** Read whenever the page is shown or searched, so signals stay reactive. */
  readonly sections: () => readonly HxSettingsSection[];
}

/** A block of items on a page. */
export interface HxSettingsSection {
  readonly id: string;
  readonly title?: string;
  readonly description?: string;
  readonly items: readonly HxSettingItem[];
  /** Dependent fields that are saved together, with one Save button for the section. */
  readonly form?: HxSettingsForm;
}

/**
 * Saves the dependent fields of a section together. The `set` of its items only stages a value, which `get`
 * returns from then on; `save` stores the staged values. What `set` throws is shown at the row of the item,
 * what `save` throws at the section.
 */
export interface HxSettingsForm {
  readonly dirty: () => boolean;
  readonly save: () => void | Promise<void>;
}

/** One choice of a `select` or `segmented` item. */
export interface HxSettingOption {
  readonly value: string;
  readonly label: string;
}

export interface HxSettingItemBase {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  /** Extra words the search matches. */
  readonly keywords?: readonly string[];
  readonly disabled?: () => boolean;
  /** Why the item is disabled. The row shows it while `disabled()` is true. */
  readonly disabledReason?: () => string | undefined;
  /**
   * What is wrong with the value, for example what a server refused. The row shows it at the control while it
   * returns a text.
   */
  readonly error?: () => string | undefined;
}

/** An item with a value. `set` saves it. */
export interface HxSettingValueItem<T> extends HxSettingItemBase {
  readonly get: () => T;
  readonly set: (value: T) => void | Promise<void>;
}

export interface HxToggleSettingItem extends HxSettingValueItem<boolean> {
  readonly kind: 'toggle';
}

export interface HxSelectSettingItem extends HxSettingValueItem<string> {
  readonly kind: 'select';
  readonly options: readonly HxSettingOption[];
}

export interface HxSegmentedSettingItem extends HxSettingValueItem<string> {
  readonly kind: 'segmented';
  readonly options: readonly HxSettingOption[];
}

export interface HxTextSettingItem extends HxSettingValueItem<string> {
  readonly kind: 'text';
  readonly placeholder?: string;
}

export interface HxNumberSettingItem extends HxSettingValueItem<number> {
  readonly kind: 'number';
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
}

/** A button that runs something. */
export interface HxActionSettingItem extends HxSettingItemBase {
  readonly kind: 'action';
  readonly buttonLabel: string;
  readonly run: () => void | Promise<void>;
  readonly severity?: HxButtonSeverity;
}

/** A value the app only shows. */
export interface HxReadonlySettingItem extends HxSettingItemBase {
  readonly kind: 'readonly';
  readonly value: () => string;
  /** Shown as a secondary line, for example the file the value comes from. */
  readonly source?: () => string;
}

/**
 * The keyboard shortcut of one command: a recorder with the effective binding, a Reset button while the user
 * overrides the default, and the commands that share the binding. It reads and writes `HxShortcutRegistry`.
 */
export interface HxShortcutSettingItem extends HxSettingItemBase {
  readonly kind: 'shortcut';
  /** The id of the command in `HxCommandRegistry`; one that is not registered shows a disabled recorder. */
  readonly commandId: string;
}

/**
 * A control the app renders itself, in the row of the item. The template gets the item as `$implicit`; it
 * applies `disabled` itself. An input in it is wired to `error` like the other controls.
 */
export interface HxCustomSettingItem extends HxSettingItemBase {
  readonly kind: 'custom';
  readonly template: TemplateRef<unknown>;
  /** Required: the search cannot read the texts the template renders. */
  readonly keywords: readonly string[];
}

/** One setting; `kind` selects how it is shown. */
export type HxSettingItem =
  | HxToggleSettingItem
  | HxSelectSettingItem
  | HxSegmentedSettingItem
  | HxTextSettingItem
  | HxNumberSettingItem
  | HxActionSettingItem
  | HxReadonlySettingItem
  | HxShortcutSettingItem
  | HxCustomSettingItem;

export type HxSettingKind = HxSettingItem['kind'];
