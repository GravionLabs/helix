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
const select = (label, { cls = '', placeholder = false, attrs = '', expanded = false } = {}) =>
  `<hx-select class="hx-select${cls}"><button type="button" class="hx-select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded="${expanded}" aria-label="City"${attrs}><span class="hx-select-label${placeholder ? ' hx-select-placeholder' : ''}">${label}</span><span class="hx-select-chevron" aria-hidden="true"></span></button></hx-select>`;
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

/** Previews in display order. `css` lists the stylesheets of `projects/ui/styles` the preview needs. */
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
];

/** Classes the components put on their markup that no CSS rule targets (state or part markers). */
export const MARKER_CLASSES = ['hx-card-content', 'hx-card-footer', 'hx-dialog-panel', 'hx-divider-center', 'hx-filled', 'hx-menu-item-submenu', 'hx-menu-root', 'hx-menu-submenu', 'hx-message-icon', 'hx-message-text'];

/** The classes a preview's markup uses (everything in `class="…"`). */
export function classesOf(html) {
  const set = new Set();
  for (const [, value] of html.matchAll(/class="([^"]*)"/g)) for (const c of value.split(/\s+/)) if (c) set.add(c);
  return set;
}
