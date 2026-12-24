// The component previews of the Design System (#528): static renditions of Helix components.
//
// Helix components are Angular, the Design System type's runtime is React, so there is no bundle.js: each
// preview is the markup the component renders (the classes of `@gravionlabs/helix-ui`, without Angular's
// bookkeeping attributes), styled by the component's real stylesheet and the resolved `--h-*` tokens in
// `components/bundle.css`. `bundle.mjs` composes the files; a test fails when a preview uses a class that
// bundle.css does not define.

const icon = (d, cls = '') =>
  `<svg class="${cls}" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLUS = icon('<path d="M12 5v14M5 12h14"/>', 'hx-button-icon');
const BOOKMARK = icon('<path d="M6 4h12v17l-6-4-6 4z"/>', 'hx-button-icon');

const FILE = icon('<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', 'hx-list-row-icon');
const BRANCH = icon('<path d="M6 4v16M6 14c8 0 12-2 12-8"/>', 'hx-list-row-icon');
const HOME = icon('<path d="M4 11l8-7 8 7v9H4z"/>', 'hx-breadcrumb-icon');
const CLOSE = icon('<path d="M6 6l12 12M18 6 6 18"/>', 'hx-button-icon');

const btn = (label, cls = '') => `<button class="hx-button ${cls}" type="button">${label}</button>`;
const SEVERITIES = ['secondary', 'success', 'info', 'warn', 'help', 'danger', 'contrast'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const row = (html) => `<div class="row">${html}</div>`;
const sev = (prefix, s) => (s && s !== 'primary' ? ` ${prefix}-${s}` : '');

// hx-select: the host draws the field, the trigger is a combobox button in it.
const select = (label, { cls = '', placeholder = false, attrs = '', expanded = false, name = 'City' } = {}) =>
  `<hx-select class="hx-select${cls}"><button type="button" class="hx-select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded="${expanded}" aria-label="${name}"${attrs}><span class="hx-select-label${placeholder ? ' hx-select-placeholder' : ''}">${label}</span><span class="hx-select-chevron" aria-hidden="true"></span></button></hx-select>`;
const option = (label, selected = false) =>
  `<div role="option" class="cdk-option hx-select-option${selected ? ' cdk-option-active' : ''}" aria-selected="${selected}"><span class="hx-select-check" aria-hidden="true"></span><span>${label}</span></div>`;

// hx-select-button: a group of native buttons with aria-pressed.
const selectButton = (label, options, { cls = '', checked = [], disabled = false } = {}) =>
  `<hx-select-button role="group" aria-label="${label}" class="hx-select-button${cls}">${options
    .map((o) => {
      const on = checked.includes(o);
      return `<button type="button" class="hx-select-button-option${on ? ' hx-select-button-option-checked' : ''}" aria-pressed="${on}"${disabled ? ' disabled' : ''}><span class="hx-select-button-content">${o}</span></button>`;
    })
    .join('')}</hx-select-button>`;

// hx-menu-panel: the list `hx-menu` and `hx-menubar` share; its items are buttons or links of a CDK menu.
const menuItem = (label, { glyph = '', badge = '', keys = [], submenu = false, expanded = false, disabled = false } = {}) =>
  `<button type="button" class="cdk-menu-item hx-menu-item${submenu ? ' hx-menu-item-submenu' : ''}" role="menuitem"${submenu ? ` aria-haspopup="menu" aria-expanded="${expanded}"` : ''}${disabled ? ' aria-disabled="true"' : ''}>${glyph}<span class="hx-menu-label">${label}</span>${badge ? `<span class="hx-menu-badge">${badge}</span>` : ''}${keys.length ? `<span class="hx-menu-shortcut">${kbd(keys)}</span>` : ''}${submenu ? '<span class="hx-menu-submenu-icon" aria-hidden="true"></span>' : ''}</button>`;
const menuPanel = (cls, label, items) =>
  `<hx-menu-panel class="hx-menu-panel ${cls}"><div class="cdk-menu hx-menu-list" role="menu" aria-label="${label}" style="width:max-content">${items}</div></hx-menu-panel>`;
const menubarItem = (label, { submenu = false, expanded = false, disabled = false } = {}) =>
  `<button type="button" class="cdk-menu-item hx-menubar-item" role="menuitem"${submenu ? ` aria-haspopup="menu" aria-expanded="${expanded}"` : ''}${disabled ? ' aria-disabled="true"' : ''}><span class="hx-menu-label">${label}</span>${submenu ? '<span class="hx-menubar-submenu-icon" aria-hidden="true"></span>' : ''}</button>`;

// hx-kbd: one cap per key, joined with a plus sign.
const kbd = (keys) =>
  `<hx-kbd class="hx-kbd hx-kbd-sm">${keys.map((k) => `<kbd class="hx-kbd-key">${k}</kbd>`).join('<span class="hx-kbd-separator" aria-hidden="true">+</span>')}</hx-kbd>`;

// hx-tab-list: the tabs sit in a scroller, which adds buttons at the ends while they overflow.
const tab = (label, { active = false, disabled = false } = {}) =>
  `<hx-tab class="hx-tab${active ? ' hx-tab-active' : ''}${disabled ? ' hx-tab-disabled' : ''}" role="tab" aria-selected="${active}"${disabled ? ' aria-disabled="true"' : ''} tabindex="${active ? 0 : -1}">${label}</hx-tab>`;
const tabNav = (side, label) =>
  `<button type="button" class="hx-tab-nav hx-tab-nav-${side}" tabindex="-1" aria-label="${label}"><span class="hx-tab-nav-icon-${side}" aria-hidden="true"></span></button>`;
const tabList = (tabs, { scrollable = false } = {}) =>
  `<hx-tab-list class="hx-tab-list${scrollable ? ' hx-tab-list-scrollable' : ''}"><hx-tab-scroller class="hx-tab-scroll">${scrollable ? tabNav('prev', 'Scroll tabs left') : ''}<div class="hx-tab-scroller"><div class="hx-tab-tabs" role="tablist">${tabs}</div></div>${scrollable ? tabNav('next', 'Scroll tabs right') : ''}</hx-tab-scroller></hx-tab-list>`;

// hx-toast-item: one message of the `hx-toast` stack.
const toast = (severity, summary, detail, action = '') =>
  `<hx-toast-item class="hx-toast-item hx-toast-${severity}" role="${severity === 'warn' || severity === 'error' ? 'alert' : 'status'}"><div class="hx-toast-content"><span class="hx-toast-icon" aria-hidden="true"></span><div class="hx-toast-text"><span class="hx-toast-summary">${summary}</span><div class="hx-toast-detail">${detail}</div></div>${action ? `<button type="button" class="hx-toast-action">${action}</button>` : ''}<button type="button" class="hx-toast-close" aria-label="Close"><span class="hx-toast-close-icon" aria-hidden="true"></span></button></div></hx-toast-item>`;

// hx-data-table: the header buttons sort, the first column selects, the paginator sits below the table.
const sortHeader = (label, order = '') =>
  `<button type="button" class="hx-data-table-sort"><span>${label}</span><span class="hx-data-table-sort-icon${order ? ` hx-data-table-sort-${order}` : ''}" aria-hidden="true"></span></button>`;
const dataRow = (i, name, role, commits, selected = false) =>
  `<tr class="hx-data-table-selectable" aria-selected="${selected}" tabindex="0"><td class="hx-data-table-select-cell"><input type="checkbox" class="hx-checkbox" aria-label="Select row ${i}"${selected ? ' checked' : ''}></td><td class="hx-data-table-align-left">${name}</td><td class="hx-data-table-align-left">${role}</td><td class="hx-data-table-align-right">${commits}</td></tr>`;
const pageButton = (kind, label, disabled = false) =>
  `<button type="button" class="hx-paginator-button hx-paginator-${kind}" aria-label="${label}" title="${label}"${disabled ? ' disabled' : ''}></button>`;
const pageLink = (page, current = false) =>
  `<button type="button" class="hx-paginator-button hx-paginator-page${current ? ' hx-paginator-page-current' : ''}" aria-label="Page ${page}"${current ? ' aria-current="page"' : ''}>${page}</button>`;

// The glyphs of the shell and the frame: an application passes icon classes (PrimeIcons), which are not
// redistributed here, so the previews draw them inline.
const glyph = (d) => icon(`<path d="${d}"/>`);
const BARS = glyph('M4 6h16M4 12h16M4 18h16');
const HOUSE = glyph('M4 11l8-7 8 7v9H4z');
const GRID = glyph('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z');
const GEAR = glyph('M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3');
const SEARCH = glyph('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4');
const SUN = glyph('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2');
const FILES = glyph('M6 3h8l4 4v14H6zM14 3v4h4');
const GIT = glyph('M6 4v16M6 14c8 0 12-2 12-8');

// hx-nav-rail-item: a link in an `li`; the active one has an accent pill beside it.
const navLink = (label, glyphSvg, active = false) =>
  `<li><a class="helix-nav-rail-link${active ? ' active' : ''}" href="#" title="${label}"${active ? ' aria-current="page"' : ''} tabindex="0">${active ? '<span class="helix-nav-rail-accent"></span>' : ''}<i class="helix-nav-rail-icon">${glyphSvg}</i><span class="helix-nav-rail-label">${label}</span></a></li>`;
const navGroup = (section, links) =>
  `<div class="helix-nav-rail-group"><button type="button" class="helix-nav-rail-section" aria-expanded="true"><span>${section}</span><i class="helix-nav-rail-section-chevron" aria-hidden="true">${glyph('M6 9l6 6 6-6')}</i></button><ul class="helix-nav-rail-list">${links}</ul></div>`;

// hx-activity-bar and hx-status-item of the desktop frame.
const activity = (label, glyphSvg, { active = false, badge = '', view = true } = {}) =>
  `<button type="button" class="hx-activity-bar-item${active ? ' hx-activity-bar-active' : ''}" aria-label="${label}"${view ? ` aria-pressed="${active}"` : ''} title="${label}" tabindex="${active ? 0 : -1}"><span class="hx-activity-bar-icon" aria-hidden="true">${glyphSvg}</span>${badge ? `<span class="hx-activity-bar-badge">${badge}</span>` : ''}</button>`;
const statusItem = (label, { button = false, tone = '' } = {}) => {
  const tag = button ? 'button type="button"' : 'span';
  return `<hx-status-item class="hx-status-item${tone ? ` hx-status-${tone}` : ''}"><${tag} class="hx-status-control">${label}</${button ? 'button' : 'span'}></hx-status-item>`;
};

/**
 * Previews in display order. `css` lists the stylesheets the preview needs: those of `projects/ui/styles` by name,
 * and the chrome of `helix-shell` and `helix-app` by the keys of `CHROME_SHEETS` (bundle.mjs).
 */
export const PREVIEWS = [
  {
    name: 'Button',
    group: 'Actions',
    height: 230,
    css: ['button'],
    selector: 'button[hx-button]',
    exportName: 'HxButton',
    entry: '@gravionlabs/helix-ui',
    summary: 'Button triggers an action; severity, variant and size say how loud it is.',
    guidelines: [
      'Use **primary** for the one main action of a view, **secondary** (a quiet neutral) for the rest, **text** and **link** for tertiary actions in dense UI.',
      'Severities carry meaning, not decoration: **success** confirms, **info** informs, **warn** needs attention, **danger** destroys or is irreversible, **help** points to guidance, **contrast** is the strongest neutral (near-black in light, white in dark).',
      'Variants: `filled` (default), `outlined`, `text`, `link`; `raised` adds a shadow, `rounded` makes a pill. Sizes: `small`, `medium`, `large`. An icon-only button (`iconOnly`) needs an `aria-label`.',
      'Text on severity fills can fall below 4.5:1 for small text; keep labels short and weight 500.',
    ],
    tokens: 'Tokens: `--h-button-*` (per severity: `primary`, `secondary`, `success`, `info`, `warn`, `help`, `danger`, `contrast`; background, border, color, hover and active states, focus ring), `--h-form-field-padding-x/y`.',
    body: [
      row(['primary', ...SEVERITIES].map((s) => btn(cap(s), sev('hx-button', s).trim())).join('')),
      row(['primary', ...SEVERITIES.slice(0, 5)].map((s) => btn(cap(s), `hx-button-outlined${sev('hx-button', s)}`)).join('')),
      row(['primary', ...SEVERITIES.slice(0, 5)].map((s) => btn(cap(s), `hx-button-text${sev('hx-button', s)}`)).join('')),
      row(
        [
          btn('Small', 'hx-button-sm'),
          btn('Default'),
          btn('Large', 'hx-button-lg'),
          btn('Rounded', 'hx-button-rounded'),
          btn('Raised', 'hx-button-raised hx-button-secondary'),
          `<button class="hx-button" type="button">${BOOKMARK}Bookmark</button>`,
          `<button class="hx-button hx-button-icon-only" type="button" aria-label="Add">${PLUS}</button>`,
          `<button class="hx-button" type="button" disabled>Disabled</button>`,
        ].join(''),
      ),
    ].join(''),
  },
  {
    name: 'Input',
    group: 'Form',
    height: 250,
    css: ['input'],
    selector: 'input[hx-input]',
    exportName: 'HxInput',
    entry: '@gravionlabs/helix-ui',
    summary: 'Input is the single-line text field, with a visible label and four states.',
    guidelines: [
      'Always pair a field with a visible `<label>`; the placeholder is a hint, not a label.',
      'The focus state swaps the border for the focus border (the primary colour): keep it visible; do not remove the outline without a replacement.',
      'Mark an invalid field with `aria-invalid="true"` (or Angular `ng-invalid ng-touched`) **and** a message below it, tied with `aria-describedby`; colour alone is not enough.',
      'Variants: `outlined` (default), `filled`; sizes `small`, `medium`, `large`; `fluid` fills its container.',
    ],
    tokens: 'Tokens: `--h-inputtext-*` (background, border, hover, focus, invalid, placeholder, padding, radius).',
    body: `<div class="stack" style="max-width:320px">
  <label class="field"><span>Username</span><input type="text" placeholder="Default" class="hx-input"></label>
  <label class="field"><span>Filled</span><input type="text" value="jkaufmann" class="hx-input hx-input-filled"></label>
  <label class="field"><span>Disabled</span><input type="text" value="Read only" disabled class="hx-input"></label>
  <label class="field"><span>Invalid</span><input type="text" value="x" class="hx-input" aria-invalid="true"><small class="msg">Username must have at least 3 characters.</small></label>
</div>`,
  },
  {
    name: 'Textarea',
    group: 'Form',
    height: 150,
    css: ['input'],
    selector: 'textarea[hx-input]',
    exportName: 'HxInput',
    entry: '@gravionlabs/helix-ui',
    summary: 'Textarea is the multi-line text field; it looks and behaves like Input.',
    guidelines: ['Use for free text longer than a line; set a sensible `rows`.', 'Shares every field token with Input; `autoResize` makes the height follow the content.'],
    tokens: 'Tokens: as Input.',
    body: `<div class="stack" style="max-width:360px"><label class="field"><span>Message</span><textarea placeholder="Your message" rows="3" class="hx-input"></textarea></label></div>`,
  },
  {
    name: 'Checkbox',
    group: 'Form',
    height: 70,
    css: ['checkbox'],
    selector: 'input[hx-checkbox]',
    exportName: 'HxCheckbox',
    entry: '@gravionlabs/helix-ui',
    summary: 'Checkbox toggles one option on or off, or selects any number from a group.',
    guidelines: ['Label every checkbox with a clickable `<label>` around or next to it.', 'Use a switch for a setting that applies immediately; a checkbox for choices submitted later.', 'It is a native `<input type="checkbox">`: `indeterminate`, `disabled` and `aria-invalid` work as for any checkbox.'],
    tokens: 'Tokens: `--h-checkbox-*` (box, border, checked fill, tick, focus ring).',
    body: row(
      `<label class="inline"><input type="checkbox" class="hx-checkbox"> Unchecked</label>` +
        `<label class="inline"><input type="checkbox" class="hx-checkbox" checked> Checked</label>` +
        `<label class="inline"><input type="checkbox" class="hx-checkbox" disabled> Disabled</label>` +
        `<label class="inline"><input type="checkbox" class="hx-checkbox" aria-invalid="true"> Invalid</label>`,
    ),
  },
  {
    name: 'Radio',
    group: 'Form',
    height: 70,
    css: ['radio'],
    selector: 'input[hx-radio]',
    exportName: 'HxRadio',
    entry: '@gravionlabs/helix-ui',
    summary: 'Radio selects exactly one option from a short list.',
    guidelines: ['Use for two to five mutually exclusive options; a select for more.', 'Group the radios under a fieldset legend; one of them is preselected unless "none" is a valid answer.'],
    tokens: 'Tokens: `--h-radiobutton-*`.',
    body: row(
      `<label class="inline"><input type="radio" class="hx-radio" name="r"> Off</label>` +
        `<label class="inline"><input type="radio" class="hx-radio" name="r" checked> On</label>` +
        `<label class="inline"><input type="radio" class="hx-radio" disabled> Disabled</label>`,
    ),
  },
  {
    name: 'Switch',
    group: 'Form',
    height: 70,
    css: ['switch'],
    selector: 'input[hx-switch]',
    exportName: 'HxSwitch',
    entry: '@gravionlabs/helix-ui',
    summary: 'Switch turns a setting on or off immediately.',
    guidelines: ['Use for settings that take effect at once (dark mode, notifications); never for a choice that needs a Save.', 'The label states the setting, not the action: "Dark mode", not "Toggle dark mode".', 'It is a native checkbox with `role="switch"`: keyboard and screen readers work as for a checkbox.'],
    tokens: 'Tokens: `--h-toggleswitch-*`.',
    body: row(
      `<label class="inline"><input type="checkbox" role="switch" class="hx-switch"> Off</label>` +
        `<label class="inline"><input type="checkbox" role="switch" class="hx-switch" checked> On</label>` +
        `<label class="inline"><input type="checkbox" role="switch" class="hx-switch" disabled> Disabled</label>`,
    ),
  },
  {
    name: 'Select',
    group: 'Form',
    height: 440,
    // select.scss pads its filter header with a `--h-multiselect-*` token, which only `multi-select` brings in.
    css: ['select', 'multi-select'],
    selector: 'hx-select',
    exportName: 'HxSelect',
    entry: '@gravionlabs/helix-ui',
    summary: 'Select picks one value from a list that opens below the field.',
    guidelines: [
      'Use for more than about five options; radios or a select button show a short list at once.',
      'Name it with a visible `<label for>` (`inputId`), an `ariaLabel` or an `hx-field`; the placeholder is a hint, not a label.',
      'Turn on `filter` for long lists and `showClear` when "no value" is a valid answer.',
      'Variants: `outlined` (default), `filled`; sizes `small`, `medium`, `large`; `fluid` fills its container.',
    ],
    tokens: 'Tokens: `--h-select-*` (field, hover, focus, invalid, disabled, overlay, option, checkmark).',
    body: `<div class="stack" style="max-width:280px">
  ${select('Select a city', { placeholder: true })}
  ${select('Rome', { cls: ' hx-filled' })}
  ${select('Filled', { cls: ' hx-select-filled hx-filled' })}
  ${select('Disabled', { cls: ' hx-select-disabled hx-filled', attrs: ' disabled' })}
  ${select('Invalid', { cls: ' hx-select-invalid', placeholder: true, attrs: ' aria-invalid="true"' })}
  ${select('Rome', { cls: ' hx-filled hx-select-open', expanded: true })}
  <div class="hx-select-panel"><div role="listbox" class="cdk-listbox hx-select-list" aria-label="City">${option('London')}${option('Rome', true)}${option('Paris')}</div></div>
</div>`,
  },
  {
    name: 'SelectButton',
    group: 'Form',
    height: 230,
    css: ['select-button'],
    selector: 'hx-select-button',
    exportName: 'HxSelectButton',
    entry: '@gravionlabs/helix-ui',
    summary: 'SelectButton shows a few options as a joined group of toggle buttons.',
    guidelines: [
      'Use for two to four short options that should all be visible, such as a view or an alignment; a select for more.',
      'Single choice by default, `multiple` for a list of values; set `allowEmpty` to `false` when one option must stay chosen.',
      'Name the group (`ariaLabel`, `ariaLabelledby` or an `<hx-field group>`).',
      'Sizes `small`, `medium`, `large`; `fluid` fills its container.',
    ],
    tokens: 'Tokens: `--h-selectbutton-*` (radius, invalid), `--h-togglebutton-*` (option, checked, hover, disabled, focus ring, sizes).',
    body: [
      row(selectButton('Alignment', ['Left', 'Center', 'Right'], { checked: ['Left'] })),
      row(selectButton('Style', ['Bold', 'Italic', 'Underline'], { checked: ['Bold', 'Italic'] })),
      row(selectButton('Layout', ['List', 'Grid'], { cls: ' hx-select-button-sm', checked: ['List'] }) + selectButton('Disabled', ['Off', 'On'], { cls: ' hx-select-button-disabled', disabled: true })),
      row(selectButton('Invalid', ['Yes', 'No'], { cls: ' hx-select-button-invalid' })),
    ].join(''),
  },
  {
    name: 'ListRow',
    group: 'Form',
    height: 290,
    css: ['list', 'button', 'badge'],
    selector: 'button[hx-list-row], a[hx-list-row]',
    exportName: 'HxList, HxListRow',
    entry: '@gravionlabs/helix-ui',
    summary: 'ListRow is a selectable or navigable row of an `hx-list`, for sidebars, results and pickers.',
    guidelines: [
      'Put the rows in an `hx-list` with an accessible name; the list is one tab stop and the arrow keys move between rows.',
      'A row is a native `button` or `a`, with `.hx-list-row-icon`, `.hx-list-row-label` (truncates) and `.hx-list-row-meta` (text or badge).',
      '`selected` marks a choice, `current` the open page or item.',
      'A second action sits next to its row in an `[hxListItem]` (`hxListRowAction`), only in a list, not in a `listbox`.',
    ],
    tokens: 'Tokens: `--h-list-row-*` (padding, gap, radius, hover, selected, current, meta, icon, disabled, focus ring).',
    body: `<div class="stack" style="max-width:320px">
  <hx-list class="hx-list" role="group" aria-label="Branches">
    <button type="button" class="hx-list-row hx-list-row-selected" aria-pressed="true">${BRANCH}<span class="hx-list-row-label">main</span><span class="hx-list-row-meta">2 h ago</span></button>
    <button type="button" class="hx-list-row" aria-pressed="false">${BRANCH}<span class="hx-list-row-label">feature/list-rows-with-a-long-name-that-truncates</span><span class="hx-list-row-meta">1 d ago</span></button>
    <button type="button" class="hx-list-row" aria-pressed="false" disabled>${BRANCH}<span class="hx-list-row-label">release (locked)</span></button>
    <a href="#" class="hx-list-row hx-list-row-current" aria-current="page">${FILE}<span class="hx-list-row-label">Current page</span></a>
    <div class="hx-list-item"><button type="button" class="hx-list-row">${FILE}<span class="hx-list-row-label">notes.md</span></button><button type="button" class="hx-list-row-action hx-button hx-button-text hx-button-danger hx-button-sm hx-button-icon-only" aria-label="Remove notes.md">${CLOSE}</button></div>
  </hx-list>
  <hx-list class="hx-list" role="listbox" aria-label="Results">
    <button type="button" class="hx-list-row hx-list-row-selected" role="option" aria-selected="true"><span class="hx-list-row-label">Button</span><span class="hx-badge hx-list-row-meta">12</span></button>
    <button type="button" class="hx-list-row" role="option" aria-selected="false"><span class="hx-list-row-label">Select</span><span class="hx-badge hx-list-row-meta">3</span></button>
  </hx-list>
</div>`,
  },
  {
    name: 'Tag',
    group: 'Data display',
    height: 100,
    css: ['tag'],
    selector: 'hx-tag',
    exportName: 'HxTag',
    entry: '@gravionlabs/helix-ui',
    summary: 'Tag labels an item with a short status or category.',
    guidelines: ['Keep to one or two words; a tag describes, it is not clickable (use a chip for removable values).', 'Severity follows the same meaning as buttons; do not use colour as the only carrier of the status.'],
    tokens: 'Tokens: `--h-tag-*` (per severity: background and color; font, padding, radius).',
    body: row(['primary', 'success', 'info', 'warn', 'danger', 'secondary', 'contrast'].map((s) => `<span class="hx-tag${sev('hx-tag', s)}">${cap(s)}</span>`).join('')) +
      row(['primary', 'success', 'info', 'warn', 'danger'].map((s) => `<span class="hx-tag hx-tag-rounded${sev('hx-tag', s)}">${cap(s)}</span>`).join('')),
  },
  {
    name: 'Badge',
    group: 'Data display',
    height: 80,
    css: ['badge'],
    selector: 'hx-badge',
    exportName: 'HxBadge',
    entry: '@gravionlabs/helix-ui',
    summary: 'Badge shows a count or a status dot, usually on another element.',
    guidelines: ['Counts above 99 read "99+"; a dot means "something changed" without a number.', 'Give the host element an accessible name that includes the count ("Messages, 3 unread").'],
    tokens: 'Tokens: `--h-badge-*` (per severity: background and color; sizes), `--h-overlaybadge-*`.',
    body: row(
      ['primary', 'success', 'info', 'warn', 'danger', 'secondary', 'contrast'].map((s, i) => `<span class="hx-badge${sev('hx-badge', s)}">${i + 1}</span>`).join('') +
        `<span class="hx-badge hx-badge-dot"></span><span class="hx-badge hx-badge-dot hx-badge-danger"></span>` +
        `<span class="hx-badge hx-badge-sm">Small</span><span class="hx-badge">Default</span><span class="hx-badge hx-badge-lg">Large</span>`,
    ),
  },
  {
    name: 'Message',
    group: 'Feedback',
    height: 300,
    css: ['message'],
    selector: 'hx-message',
    exportName: 'HxMessage',
    entry: '@gravionlabs/helix-ui',
    summary: 'Message shows inline feedback next to the thing it is about.',
    guidelines: ['Use inline messages for validation and page-level status; a toast for transient confirmation.', 'Say what happened and what to do next; `error` for blocking problems, `warn` for risks, `success` for completion, `info` for neutral notes.', 'Variants: `simple` (text only), `outlined`, `filled` (default).'],
    tokens: 'Tokens: `--h-message-*` (per severity, per variant: background, border, color).',
    body: `<div class="stack">${['info', 'success', 'warn', 'error', 'secondary', 'contrast']
      .map((s) => `<div role="alert" class="hx-message hx-message-${s}"><div class="hx-message-content"><span class="hx-message-icon" aria-hidden="true"></span><span class="hx-message-text">${cap(s)}: a short sentence that says what happened.</span></div></div>`)
      .join('')}<div role="alert" class="hx-message hx-message-error hx-message-outlined"><div class="hx-message-content"><span class="hx-message-icon" aria-hidden="true"></span><span class="hx-message-text">Outlined error variant.</span></div></div></div>`,
  },
  {
    name: 'Card',
    group: 'Container',
    height: 200,
    css: ['card', 'button'],
    selector: 'hx-card',
    exportName: 'HxCard',
    entry: '@gravionlabs/helix-ui',
    summary: 'Card groups related content and actions on one surface.',
    guidelines: ['One card, one subject; do not nest cards.', 'The surface is the content background with a hairline border and the content radius; a shadow is not used at rest.', 'The title is a real heading (`headingLevel`); supporting text in the muted colour; actions in the footer, primary last.'],
    tokens: 'Tokens: `--h-card-*` (background, color, border, radius, shadow, body padding, gap, title, subtitle).',
    body: `<div class="hx-card" style="max-width:380px"><div class="hx-card-body"><div class="hx-card-caption"><h3 class="hx-card-title">Deploy to staging</h3><div class="hx-card-subtitle">Last run 12 minutes ago</div></div><div class="hx-card-content"><p style="margin:0">Builds the libraries and the demo, then publishes the preview to the staging site.</p></div><div class="hx-card-footer" style="display:flex;gap:.5rem;margin-top:1rem">${btn('Cancel', 'hx-button-secondary')}${btn('Deploy')}</div></div></div>`,
  },
  {
    name: 'Divider',
    group: 'Container',
    height: 170,
    css: ['divider'],
    selector: 'hx-divider',
    exportName: 'HxDivider',
    entry: '@gravionlabs/helix-ui',
    summary: 'Divider separates content with a hairline, optionally labelled.',
    guidelines: ['Prefer spacing to dividers; use one where groups need an explicit break.', 'A label ("or") sits centred by default; use `align` to move it to the start or the end.'],
    tokens: 'Tokens: `--h-divider-*` (border color, content padding).',
    body: `<div class="stack">
  <p style="margin:0">Above</p>
  <div role="separator" class="hx-divider hx-divider-horizontal"></div>
  <p style="margin:0">Between</p>
  <div role="separator" class="hx-divider hx-divider-horizontal hx-divider-dashed hx-divider-center"><b>OR</b></div>
  <p style="margin:0">Below</p>
</div>`,
  },
  {
    name: 'ProgressBar',
    group: 'Feedback',
    height: 130,
    css: ['progress'],
    selector: 'hx-progress-bar',
    exportName: 'HxProgressBar',
    entry: '@gravionlabs/helix-ui',
    summary: 'ProgressBar shows how far a known operation has come, or that one is running.',
    guidelines: ['Determinate when the total is known; indeterminate otherwise.', 'Name it (`ariaLabel`) and announce the value to assistive technology (`role="progressbar"`, `aria-valuenow`).'],
    tokens: 'Tokens: `--h-progressbar-*` (track, value, label, height, radius).',
    body: `<div class="stack" style="max-width:360px">
  <div role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuenow="40" aria-valuemax="100" class="hx-progress-bar"><div class="hx-progress-bar-value" style="width:40%"><span class="hx-progress-bar-label">40%</span></div></div>
  <div role="progressbar" aria-label="Install" aria-valuemin="0" aria-valuenow="85" aria-valuemax="100" class="hx-progress-bar"><div class="hx-progress-bar-value" style="width:85%"><span class="hx-progress-bar-label">85%</span></div></div>
  <div role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" class="hx-progress-bar hx-progress-bar-indeterminate"><div class="hx-progress-bar-value"></div></div>
</div>`,
  },
  {
    name: 'Dialog',
    group: 'Overlay',
    height: 300,
    css: ['dialog', 'input', 'button'],
    selector: 'hx-dialog',
    exportName: 'HxDialog',
    entry: '@gravionlabs/helix-ui',
    summary: 'Dialog asks for a decision or a few fields in a window above the page.',
    guidelines: [
      'Use for a task that must be finished or cancelled before going on; a popover for a small, dismissable extra.',
      'Give it a `header`, which names it; without one set `ariaLabel`.',
      'Actions go in the footer (`hxDialogFooter`), primary last; `hxDialogFooterStart` sets one apart at the start.',
      'Pick the width by content with `size`: `sm` for a confirmation, `md` (default) for a few fields, `lg` for a wide form or table.',
      'A modal dialog traps the focus and gives it back on close; `canClose` can keep it open while there are unsaved changes.',
    ],
    tokens: 'Tokens: `--h-dialog-*` (background, border, radius, shadow, header, title, content, footer, widths), `--h-mask-background`.',
    body: `<div class="hx-dialog-backdrop" style="display:flex;justify-content:center;padding:24px">
  <div class="hx-dialog-panel hx-dialog-size-sm" style="max-width:100%">
    <hx-dialog-frame class="hx-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <h2 class="hx-dialog-title" id="dialog-title">Edit profile</h2>
      <div class="hx-dialog-content"><label class="field"><span>Username</span><input type="text" value="jkaufmann" class="hx-input"></label></div>
      <div class="hx-dialog-footer"><div class="hx-dialog-footer-start"></div>${btn('Cancel', 'hx-button-text')}${btn('Save')}</div>
      <button type="button" class="hx-dialog-close" aria-label="Close"><span class="hx-dialog-close-icon" aria-hidden="true"></span></button>
    </hx-dialog-frame>
  </div>
</div>`,
  },
  {
    name: 'Popover',
    group: 'Overlay',
    height: 220,
    css: ['popover', 'input', 'button'],
    selector: 'hx-popover',
    exportName: 'HxPopover',
    entry: '@gravionlabs/helix-ui',
    summary: 'Popover shows a small panel with any content next to the element that opened it.',
    guidelines: [
      'Use for a small extra that an outside click or Escape may dismiss; a dialog when an answer is required.',
      'Name it with `ariaLabel` or `ariaLabelledBy` and put `aria-haspopup="dialog"` on the trigger.',
      'It opens below the element, or above when there is no room; the arrow points back at the element.',
    ],
    tokens: 'Tokens: `--h-popover-*` (background, border, radius, shadow, content padding, gutter, arrow offset).',
    body: `<div class="stack" style="align-items:flex-start;gap:0">
  <button class="hx-button" type="button" aria-haspopup="dialog" aria-expanded="true">Share</button>
  <div class="hx-popover" role="dialog" aria-label="Share this page" style="width:320px"><div class="hx-popover-content"><div class="stack"><label class="field"><span>Link</span><input type="text" value="https://gravionlabs.github.io/helix/" readonly class="hx-input"></label>${row(btn('Copy link', 'hx-button-sm'))}</div></div></div>
</div>`,
  },
  {
    name: 'Toast',
    group: 'Overlay',
    height: 340,
    css: ['toast'],
    selector: 'hx-toast',
    exportName: 'HxToast, HxMessageService',
    entry: '@gravionlabs/helix-ui',
    summary: 'Toast confirms or reports something in a corner of the screen without interrupting.',
    guidelines: [
      'Use for transient feedback; a message next to the field or section for anything the user must act on there.',
      'A short `summary` says what happened, `detail` adds what is needed; one `action` such as "Undo" at most.',
      'Severities: `info`, `success`, `warn`, `error`, `secondary`, `contrast`; `warn` and `error` are announced as alerts.',
    ],
    tokens: 'Tokens: `--h-toast-*` (per severity: background, border, color, detail, shadow; width, content, close button).',
    body: `<hx-toast class="hx-toast" style="position:static">${toast('success', 'Saved', 'Your profile is up to date.')}${toast('info', 'File deleted', 'notes.md was removed.', 'Undo')}${toast('warn', 'Storage almost full', '9.5 of 10 GB are in use.')}${toast('error', 'Upload failed', 'The server did not answer.')}</hx-toast>`,
  },
  {
    name: 'Tooltip',
    group: 'Overlay',
    height: 130,
    css: ['tooltip', 'kbd', 'button'],
    selector: '[hx-tooltip]',
    exportName: 'HxTooltip',
    entry: '@gravionlabs/helix-ui',
    summary: 'Tooltip explains an element in a few words on hover or keyboard focus.',
    guidelines: [
      'A hint, never the only place for essential information: it is not there for touch.',
      'An icon-only button still needs its own `aria-label`.',
      '`hxTooltipPosition` is `top` (default), `right`, `bottom` or `left`; `hxTooltipShortcut` adds key caps.',
    ],
    tokens: 'Tokens: `--h-tooltip-*` (background, color, padding, radius, shadow, max width).',
    body: `<div class="stack" style="align-items:flex-start;gap:4px">
  <hx-tooltip-bubble class="hx-tooltip" role="tooltip" id="tooltip-save">Save the file ${kbd(['Ctrl', 'S'])}</hx-tooltip-bubble>
  <button class="hx-button" type="button" aria-describedby="tooltip-save">Save</button>
</div>`,
  },
  {
    name: 'Menu',
    group: 'Navigation',
    height: 300,
    css: ['menu', 'kbd'],
    selector: 'hx-menu',
    exportName: 'HxMenu',
    entry: '@gravionlabs/helix-ui',
    summary: 'Menu lists actions or destinations, inline or as a popup, with submenus.',
    guidelines: [
      'Pass the items as `model` and name the menu with `ariaLabel`.',
      'With `popup` it opens at the trigger (`toggle($event)`), which carries `aria-haspopup="menu"`, or at a point (`showAt`) as a context menu.',
      'On the first level an item with children and no action of its own is a group heading; deeper levels open as submenus.',
    ],
    tokens: 'Tokens: `--h-menu-*` (list, item, heading, separator), `--h-tieredmenu-*` (open item, submenu arrow).',
    body: `<div class="row" style="align-items:flex-start">
  <hx-menu class="hx-menu">${menuPanel(
    'hx-menu-root',
    'File',
    `<div class="hx-menu-group" role="group" aria-label="Document"><div class="hx-menu-heading" role="presentation">Document</div>${menuItem('New', { keys: ['Ctrl', 'N'] })}${menuItem('Open', { keys: ['Ctrl', 'O'] })}${menuItem('Share', { submenu: true, expanded: true })}</div><div class="hx-menu-separator" role="separator"></div>${menuItem('Notifications', { badge: '3' })}${menuItem('Delete', { disabled: true })}`,
  )}</hx-menu>
  <div style="margin-top:80px">${menuPanel('hx-menu-submenu', 'Share', `${menuItem('Copy link')}${menuItem('Send by email')}`)}</div>
</div>`,
  },
  {
    name: 'Menubar',
    group: 'Navigation',
    height: 210,
    css: ['menu', 'menubar', 'button'],
    selector: 'hx-menubar',
    exportName: 'HxMenubar',
    entry: '@gravionlabs/helix-ui',
    summary: 'Menubar is a horizontal menu with dropdown submenus, for the main commands of an application.',
    guidelines: [
      'Pass the items as `model` and name the bar with `ariaLabel`.',
      'Content marked `hxMenubarStart` and `hxMenubarEnd` sits before and after the items.',
      'Below `breakpoint` the items collapse into one button that opens them as a popup menu.',
    ],
    tokens: 'Tokens: `--h-menubar-*` (bar, item, submenu, separator, mobile button).',
    body: `<hx-menubar class="hx-menubar">
  <div class="hx-menubar-start"><strong>Helix</strong></div>
  <div class="cdk-menu-bar hx-menubar-list" role="menubar" aria-label="Main">${menubarItem('File', { submenu: true, expanded: true })}${menubarItem('Edit', { submenu: true })}<div class="hx-menubar-separator" role="separator"></div>${menubarItem('Help')}${menubarItem('Admin', { disabled: true })}</div>
  <div class="hx-menubar-end">${btn('Sign in', 'hx-button-sm')}</div>
</hx-menubar>
<div style="margin:4px 0 0 56px">${menuPanel('hx-menubar-submenu', 'File', `${menuItem('New')}${menuItem('Open')}<div class="hx-menu-separator" role="separator"></div>${menuItem('Close')}`)}</div>`,
  },
  {
    name: 'Breadcrumb',
    group: 'Navigation',
    height: 100,
    css: ['breadcrumb'],
    selector: 'hx-breadcrumb',
    exportName: 'HxBreadcrumb',
    entry: '@gravionlabs/helix-ui',
    summary: 'Breadcrumb shows the path to the current page and the way back up.',
    guidelines: [
      'Use for hierarchies of three levels or more; the last item is the current page and is not a link.',
      'Set `home` for the first step; an icon-only home link is named "Home".',
      'Labels are the page names, short enough to stay on one line.',
    ],
    tokens: 'Tokens: `--h-breadcrumb-*` (background, padding, gap, item, icon, separator, focus ring).',
    body: `<hx-breadcrumb class="hx-breadcrumb"><nav aria-label="Breadcrumb"><ol class="hx-breadcrumb-list"><li class="hx-breadcrumb-item"><a class="hx-breadcrumb-link" href="#" aria-label="Home">${HOME}</a></li><li class="hx-breadcrumb-separator" aria-hidden="true"></li><li class="hx-breadcrumb-item"><a class="hx-breadcrumb-link" href="#"><span>Components</span></a></li><li class="hx-breadcrumb-separator" aria-hidden="true"></li><li class="hx-breadcrumb-item"><span class="hx-breadcrumb-link" aria-current="page"><span>Breadcrumb</span></span></li></ol></nav></hx-breadcrumb>`,
  },
  {
    name: 'Tabs',
    group: 'Navigation',
    height: 210,
    css: ['tabs'],
    selector: 'hx-tabs',
    exportName: 'HxTabs, HxTabList, HxTab, HxTabPanels, HxTabPanel',
    entry: '@gravionlabs/helix-ui',
    summary: 'Tabs switch between panels of related content in the same place.',
    guidelines: [
      'Use for a few peer views of one subject; a stepper for a sequence, a menu for destinations.',
      'Labels are short nouns; give each `hx-tab` and its `hx-tab-panel` the same `value`.',
      'With `scrollable`, buttons at the ends of the list scroll tabs that overflow.',
      'A panel with `<ng-template hxTabContent>` is created when first shown; `keepAlive` keeps it afterwards.',
    ],
    tokens: 'Tokens: `--h-tabs-*` (tab list, tab, active bar, panel, scroll buttons, focus ring).',
    body: `<div class="stack">
  <hx-tabs class="hx-tabs">${tabList(`${tab('Profile', { active: true })}${tab('Billing')}${tab('Soon', { disabled: true })}`)}<hx-tab-panels class="hx-tab-panels"><hx-tab-panel class="hx-tab-panel" role="tabpanel">Your name and picture, as others see them.</hx-tab-panel></hx-tab-panels></hx-tabs>
  <hx-tabs class="hx-tabs" style="max-width:360px;overflow:hidden">${tabList(['Overview', 'Activity', 'Settings', 'Members', 'Integrations'].map((l, i) => tab(l, { active: i === 1 })).join(''), { scrollable: true })}</hx-tabs>
</div>`,
  },
  {
    name: 'DataTable',
    group: 'Data display',
    height: 360,
    // select.scss (the rows-per-page select of the paginator) reads a `--h-multiselect-*` token, as in Select.
    css: ['table', 'data-table', 'paginator', 'select', 'multi-select', 'checkbox'],
    selector: 'hx-data-table',
    exportName: 'HxDataTable',
    entry: '@gravionlabs/helix-ui',
    summary: 'DataTable shows rows in columns with sorting, selection and pages.',
    guidelines: [
      'Describe the columns with `columns` and pass the rows as `value`; name the table with `caption` or `ariaLabel`.',
      'Mark a column `sortable` or `filter` only where it helps; align numbers to the right.',
      'With `paginator` and `rows` the table pages itself and shows an `hx-paginator` below; `rowsPerPageOptions` adds the page size select.',
      'Variants: `stripedRows`, `showGridlines`, `size` (`small`, `large`); `loading` covers the table with a spinner.',
    ],
    tokens: 'Tokens: `--h-datatable-*` (header, row, striped, selected, sort icon, cell padding), `--h-paginator-*` (bar, button, current page).',
    body: `<hx-data-table class="hx-data-table"><div class="hx-data-table-frame">
  <div class="hx-table-scroll hx-data-table-scroll"><table class="hx-table hx-table-striped hx-table-hoverable">
    <caption class="hx-data-table-caption-hidden">Contributors</caption>
    <thead><tr><th scope="col" class="hx-data-table-select-cell"><input type="checkbox" class="hx-checkbox" aria-label="Select all rows"></th><th scope="col" class="hx-data-table-align-left hx-data-table-sorted" aria-sort="ascending">${sortHeader('Name', 'asc')}</th><th scope="col" class="hx-data-table-align-left">Role</th><th scope="col" class="hx-data-table-align-right" aria-sort="none">${sortHeader('Commits')}</th></tr></thead>
    <tbody>${dataRow(1, 'Ada Lovelace', 'Maintainer', 152)}${dataRow(2, 'Alan Turing', 'Reviewer', 98, true)}${dataRow(3, 'Grace Hopper', 'Maintainer', 211)}${dataRow(4, 'Linus Pauling', 'Contributor', 17)}</tbody>
  </table></div>
  <hx-paginator class="hx-paginator hx-data-table-paginator"><nav class="hx-paginator-nav" aria-label="Pagination"><span class="hx-paginator-report">1 - 4 of 12</span><div class="hx-paginator-pages">${pageButton('first', 'First page', true)}${pageButton('prev', 'Previous page', true)}${pageLink(1, true)}${pageLink(2)}${pageLink(3)}${pageButton('next', 'Next page')}${pageButton('last', 'Last page')}</div>${select('4', { cls: ' hx-paginator-rows hx-filled', name: 'Rows per page' })}</nav></hx-paginator>
</div></hx-data-table>`,
  },
  {
    name: 'Shell',
    group: 'Application',
    height: 480,
    css: ['breadcrumb', 'input', 'shell/variables', 'shell/topbar', 'shell/nav-rail', 'shell/nav-rail-item', 'shell/status-bar', 'shell/app-layout'],
    selector: 'helix-topbar, helix-nav-rail',
    exportName: 'HelixAppLayout, HelixTopbar, HelixNavRail, HelixStatusBar',
    entry: '@gravionlabs/helix-shell',
    summary: 'The shell chrome of a web application: a navigation rail, a page header and a status bar around the content panel.',
    guidelines: [
      '`helix-app-layout` composes the parts; use them alone only for a layout of your own.',
      'The rail takes grouped items (`model`), filters them with Mod+K and collapses to icons.',
      'The topbar is the head of the content panel: breadcrumbs or the page title, then the actions of its `actions` list.',
      'The application also loads `@gravionlabs/helix-shell/styles.css`; its icons are CSS classes (PrimeIcons).',
    ],
    tokens: 'Tokens: `--helix-*` (nav width, topbar and status bar height, panel gap and radius, surfaces), which alias the `--h-surface-*` and `--h-border-*` roles.',
    body: `<div class="layout-wrapper layout-static" style="position:relative;transform:translateZ(0);height:440px">
  <helix-nav-rail style="display:contents"><aside class="helix-nav-rail">
    <div class="helix-nav-rail-brand"><a href="#"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" style="color:var(--primary-color)" aria-hidden="true"><path d="M6 2.5C6 8 18 10 18 14s-6 6-6 7.5M18 2.5C18 8 6 10 6 14s6 6 6 7.5"/></svg><span class="helix-nav-rail-brand-text"><span>Helix</span></span></a></div>
    <div class="helix-nav-rail-search"><i aria-hidden="true">${SEARCH}</i><input type="search" placeholder="Search" aria-label="Filter navigation"><kbd aria-hidden="true">Ctrl K</kbd></div>
    <nav class="helix-nav-rail-nav" aria-label="Main">${navGroup('Home', `${navLink('Dashboard', HOUSE, true)}${navLink('Projects', GRID)}`)}${navGroup('Admin', navLink('Settings', GEAR))}</nav>
    <div class="helix-nav-rail-footer"><button type="button" class="helix-nav-rail-collapse-button" aria-label="Collapse navigation" aria-expanded="true"><i>${glyph('M12 6l-6 6 6 6M18 6l-6 6 6 6')}</i></button></div>
  </aside></helix-nav-rail>
  <div class="layout-main-container"><div class="layout-panel">
    <helix-topbar><div class="layout-topbar">
      <div class="layout-topbar-start"><button type="button" class="layout-menu-button layout-topbar-action layout-menu-button-mobile-only" aria-label="Toggle navigation"><i>${BARS}</i></button><hx-breadcrumb class="hx-breadcrumb"><nav aria-label="Breadcrumb"><ol class="hx-breadcrumb-list"><li class="hx-breadcrumb-item"><a class="hx-breadcrumb-link" href="#" aria-label="Home">${HOME}</a></li><li class="hx-breadcrumb-separator" aria-hidden="true"></li><li class="hx-breadcrumb-item"><span class="hx-breadcrumb-link" aria-current="page"><span>Dashboard</span></span></li></ol></nav></hx-breadcrumb></div>
      <div class="layout-topbar-center layout-topbar-zone" style="width:10rem"><helix-search-action style="display:flex;flex:1 1 auto;min-width:0"><input type="search" class="hx-input helix-search-action-input" style="flex:1 1 auto;min-width:0;height:var(--helix-control-height,32px);padding-block:0" aria-label="Search" placeholder="Search"></helix-search-action></div>
      <div class="layout-topbar-end layout-topbar-zone"><helix-dark-mode-action style="display:inline-flex;align-items:center;justify-content:center;width:var(--helix-control-height,32px);height:var(--helix-control-height,32px)"><button type="button" class="layout-topbar-action" aria-label="Toggle dark mode"><i style="font-size:1.4rem">${SUN}</i></button></helix-dark-mode-action></div>
    </div></helix-topbar>
    <div class="layout-main">The page of the active route.</div>
  </div></div>
  <helix-status-bar><div class="helix-status-bar"><span class="helix-status-bar-brand">Helix</span><div class="helix-status-bar-versions"><span class="helix-status-bar-version"><span class="helix-status-bar-version-label">App:</span><span class="helix-status-bar-version-value">1.4.0</span></span></div><div class="helix-status-bar-end"></div></div></helix-status-bar>
</div>`,
  },
  {
    name: 'AppShell',
    group: 'Application',
    height: 400,
    css: ['splitter', 'app/styles', 'app/workbench'],
    selector: 'hx-app-shell',
    exportName: 'HxAppShell, HxAppToolbar, HxActivityBar, HxStatusBar, HxStatusItem',
    entry: '@gravionlabs/helix-app/workbench',
    summary: 'AppShell is the frame of a desktop application: toolbar, activity bar, sidebar, content and status bar.',
    guidelines: [
      'Fill the slots `toolbar`, `activity`, `sidebar`, `status` and, if needed, `panel`, `bottom` and `activity-end`; the unslotted content is the main area.',
      'The activity bar picks the one sidebar view; selecting the active view again collapses the sidebar.',
      'The splitter resizes the sidebar with the pointer or the arrow keys; keep `sidebarWidth` and `collapsed` between sessions.',
      'The application also loads `@gravionlabs/helix-app/workbench.css`.',
    ],
    tokens: 'Tokens: `--h-surface-frame`, `--h-content-*`, `--h-splitter-*`; `--helix-panel-gap` and `--helix-panel-radius` set the inset of the panels.',
    body: `<hx-app-shell class="hx-app-shell" style="height:360px">
  <hx-app-toolbar class="hx-app-toolbar" slot="toolbar"><div class="hx-app-toolbar-start"></div><div class="hx-app-toolbar-centre">helix — main</div><div class="hx-app-toolbar-end"></div></hx-app-toolbar>
  <div class="hx-app-shell-body">
    <hx-activity-bar class="hx-activity-bar" role="toolbar" aria-orientation="vertical" aria-label="Activity bar"><div class="hx-activity-bar-group">${activity('Explorer', FILES, { active: true })}${activity('Source control', GIT, { badge: '3' })}${activity('Search', SEARCH)}</div><div class="hx-activity-bar-group hx-activity-bar-bottom">${activity('Settings', GEAR, { view: false })}</div></hx-activity-bar>
    <div class="hx-app-shell-sidebar" style="width:180px"><nav style="padding:8px 12px" aria-label="Explorer">README.md<br>package.json<br>projects</nav></div>
    <hx-splitter class="hx-splitter hx-splitter-vertical hx-app-shell-resizer" role="separator" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuenow="180" aria-valuemin="160" aria-valuemax="480" tabindex="0"><span class="hx-splitter-grip" aria-hidden="true"><i></i><i></i><i></i></span></hx-splitter>
    <div class="hx-app-shell-main"><main class="hx-app-shell-content"><div style="padding:12px 16px">The tabs and editors of the application.</div></main><div class="hx-app-shell-bottom" hidden></div></div>
  </div>
  <hx-status-bar class="hx-status-bar" slot="status"><div class="hx-status-group hx-status-start">${statusItem('main', { button: true })}${statusItem('2 warnings', { tone: 'warn' })}</div><div class="hx-status-group hx-status-end">${statusItem('Update 1.5.0', { button: true, tone: 'accent' })}${statusItem('UTF-8')}</div></hx-status-bar>
</hx-app-shell>`,
  },
];

/** Classes the components put on their markup that no CSS rule targets (state or part markers). */
export const MARKER_CLASSES = ['hx-card-content', 'hx-card-footer', 'hx-dialog-panel', 'hx-divider-center', 'helix-search-action-input', 'hx-activity-bar-bottom', 'hx-data-table-align-left', 'hx-filled', 'hx-menu-item-submenu', 'hx-menu-root', 'hx-menu-submenu', 'hx-message-icon', 'hx-message-text', 'hx-paginator-page', 'hx-status-end', 'hx-status-start'];

/** The classes a preview's markup uses (everything in `class="…"`). */
export function classesOf(html) {
  const set = new Set();
  for (const [, value] of html.matchAll(/class="([^"]*)"/g)) for (const c of value.split(/\s+/)) if (c) set.add(c);
  return set;
}
