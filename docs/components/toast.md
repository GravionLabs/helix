# Toast

`hx-toast` shows short messages that go away. Put one in the root component and send messages with
`HxMessageService`.

```ts
import { HxMessageService, HxToast } from '@gravionlabs/helix-ui';
```

```html
<hx-toast position="top-right" />
<hx-toast key="form" position="bottom-center" />
```

```ts
readonly messages = inject(HxMessageService);
this.messages.add({ severity: 'success', summary: 'Saved', detail: 'The order was saved.' });
this.messages.add({ severity: 'error', summary: 'Failed', sticky: true, key: 'form' });
this.messages.clear('form');
```

`add({ severity, summary, detail, life, sticky, closable, key, action })` returns the id of the message; `remove(id)` and
`clear(key?)` take messages away. `life` is 3000 ms by default, `sticky` keeps the message until it is closed,
`closable` (default `true`) shows the close button.

| Input      | Type                                                                                                          | Default       | Description                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------- |
| `position` | `'top-left' \| 'top-center' \| 'top-right' \| 'center' \| 'bottom-left' \| 'bottom-center' \| 'bottom-right'` | `'top-right'` | Where the stack sits.                                                      |
| `key`      | `string`                                                                                                      |               | Show only messages sent with this key (without a key: those sent without). |

- **Accessibility:** every message is a live region: `role="status"` with `aria-live="polite"` for info, success,
  secondary and contrast; `role="alert"` with `aria-live="assertive"` for warn and error. The close button is named.
  The timer of a message pauses while the pointer or the focus is on it, so it is not removed while someone reads it or
  reaches for its close button. Motion stops under `prefers-reduced-motion`.

## Action

A message can carry one action, so an app can offer Undo instead of asking first. The button sits before the close
button; pressing it runs `run` once and closes the toast. The toast does not take the focus when it appears; the button
is reachable with Tab, and the timer pauses while the focus is inside. Close a toast from code with `remove(id)`.

```ts
const id = this.messages.add({
  summary: 'Project hidden',
  life: 6000,
  action: { label: 'Undo', run: () => this.unhide() },
});
// later, when the hidden thing is gone: this.messages.remove(id);
```

## `hx-toast-item`

`hx-toast` renders one `hx-toast-item` per message; an app does not place it itself.

| Input     | Type             | Default  | Description           |
| --------- | ---------------- | -------- | --------------------- |
| `message` | `HxToastMessage` | required | The message it shows. |

## Tokens

The look comes from the design tokens `--h-toast-*` (see [Theming](../HELIX-UI.md#theming)); override them in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
