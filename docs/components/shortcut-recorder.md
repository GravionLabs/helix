# Shortcut recorder

`hx-shortcut-recorder` records a keyboard shortcut. The user clicks the button (or presses Enter or Space on it), presses a combination and the control holds it and shows it as key caps ([`hx-kbd`](kbd.md)). The value is a spec of [`hxShortcut`](kbd.md), such as `Mod+Shift+K`, or `null`.

```ts
import { HxShortcutRecorder } from '@gravionlabs/helix-ui';
```

```html
<hx-shortcut-recorder ariaLabel="Command palette" [(ngModel)]="palette" />

<hx-field label="Open file">
  <hx-shortcut-recorder [formField]="form.openFile" />
</hx-field>
```

| Input                          | Type                             | Default                            | Description                                                |
| ------------------------------ | -------------------------------- | ---------------------------------- | ---------------------------------------------------------- |
| `value`                        | `string \| null` (two-way)       | `null`                             | The `hxShortcut` spec.                                     |
| `allowPlain`                   | `boolean`                        | `false`                            | Also accept a binding without a modifier (`K`, `Shift+K`). |
| `disabled`, `invalid`          | `boolean`                        | `false`                            | No recording and clearing; invalid look.                   |
| `inputId`                      | `string`                         | generated                          | The `id` of the button, for a `<label for>`.               |
| `ariaLabel`, `ariaLabelledby`  | `string`                         | `'Shortcut'`                       | The name; the button reads it with the current shortcut.   |
| `ariaDescribedby`              | `string`                         |                                    | The `id` of a text that describes the control.             |
| `emptyLabel`, `recordingLabel` | `string`                         | `'Not set'`, `'Press a shortcut…'` | The texts of the idle and the recording state.             |
| `clearLabel`                   | `string`                         | `'Clear shortcut'`                 | The name of the clear button.                              |
| `size`                         | `'small' \| 'medium' \| 'large'` | `'medium'`                         | Field size.                                                |

| Output            | Description                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `touch`           | The control was touched; forms mark the field as touched.                                  |
| `recordingChange` | `true` when recording starts, `false` when it ends. The `recording` signal holds the same. |

- **Recording:** the next key event that `hxBindingFromEvent` turns into a binding which `hxIsBindingAllowed` accepts becomes the value and ends recording. Modifiers alone are ignored. Escape without modifiers, a blur and a second click cancel and keep the old value.
- **No app shortcut runs meanwhile:** every key event is stopped (`preventDefault`, `stopPropagation`). To switch native menu accelerators off as well, listen to `recordingChange`.
- **Not allowed:** a combination without Ctrl, Alt or Cmd (and not a function key) is not taken unless `allowPlain`; the control keeps recording and a polite live region says `needs Ctrl, Alt or Cmd`.
- **Conflicts** with other commands are not checked here; the settings view of helix-app shows them.
- **Forms:** `ngModel`, reactive forms and signal forms (`[formField]`); works in `hx-field`.
- **Accessibility:** a button named by the label and the current shortcut (`Command palette: Ctrl+K`), with `aria-pressed` while recording; the clear button keeps the focus on the control.

## Tokens

The look comes from the design tokens `--h-inputtext-*`, `--h-button-*` and `--h-kbd-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
