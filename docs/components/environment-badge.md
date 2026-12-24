# Environment badge

`hx-environment-badge` says which environment the application runs in: a pill built on [`hx-tag`](tag.md).

```ts
import { HxEnvironmentBadge } from '@gravionlabs/helix-ui';
```

```html
<hx-environment-badge environment="staging" />
<hx-environment-badge [environment]="{ label: 'Canary', severity: 'warn' }" />
```

| Input         | Type                                                        | Default | Description                                      |
| ------------- | ----------------------------------------------------------- | ------- | ------------------------------------------------ |
| `environment` | `HxEnvironment \| HxCustomEnvironment \| string` (required) |         | A known name, or your own `{ label, severity }`. |

| Name          | Severity  | Label       |
| ------------- | --------- | ----------- |
| `development` | `success` | Development |
| `testing`     | `info`    | Testing     |
| `staging`     | `warn`    | Staging     |
| `production`  | `error`   | Production  |

Any other string reads "Unknown". The severity of a custom environment is `info`, `warn`, `error` or `success`
(`error` has the danger colours); a custom environment has no icon. `helix-environment-badge`, the name of
`helix-shell`, works as well until that package is gone ([ADR 0041](../adr/0041-helix-app-takes-over-helix-shell.md)).

- **Accessibility:** plain text with no role; the icon (inline SVG) is `aria-hidden`.

## Tokens

The colours are the `--h-tag-*` tokens of the severity; the text of `warn` mixes in `--h-text-color` to stay readable.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
