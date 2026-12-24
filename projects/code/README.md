# @gravionlabs/helix-code

Code editing for Angular apps built on Helix: a CodeMirror editor host, diff and merge views, and Git views.

| Entry                         | Content                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| `@gravionlabs/helix-code`     | `hx-code-editor`, `hx-diff-view` with comments, threads and findings, `hx-conflict-merge`, theme. |
| `@gravionlabs/helix-code/git` | `hx-changed-files` and `hx-commit-graph`. Imports no CodeMirror package.                          |

The library has no Git, file system or Tauri access: data comes in through inputs, events go out through outputs.
See [ADR 0007](../../docs/adr/0007-helix-code-package.md).

```sh
pnpm add @gravionlabs/helix-code
```

```ts
import { HxCodeEditor } from '@gravionlabs/helix-code';
import { HxCommitGraph } from '@gravionlabs/helix-code/git';
```

```html
<hx-code-editor aria-label="Source" path="src/app/app.ts" [(value)]="text" />
```

## Peer dependencies

Required: `@angular/core`, `@angular/common`, `@angular/cdk` and `@angular/forms` (`>=22`).

Optional, for the main entry only (an app that uses only `/git` installs none of them): `@codemirror/commands`,
`@codemirror/language`, `@codemirror/language-data`, `@codemirror/merge`, `@codemirror/search`, `@codemirror/state`
and `@codemirror/view` (`^6`), and `@lezer/highlight` (`^1`).

## Styles

The views read `--h-*` variables. Load the Helix tokens (`@gravionlabs/helix-ui/tokens.css`) or define the variables
yourself; `@gravionlabs/helix-ui` is not a peer dependency.

## Documentation

[Helix Code](https://github.com/GravionLabs/helix/blob/main/docs/HELIX-CODE.md): theme, languages, editor, diff,
review, conflicts, changed files and commit graph.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
