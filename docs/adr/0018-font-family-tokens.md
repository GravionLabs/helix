# ADR 0018: Font family tokens in helix-ui

- Status: Proposed
- Date: 2026-11-29
- Issues: #1247 (Feature #1242)

## Context

`--helix-font-sans`, `--helix-font-display` and `--helix-font-mono` were declared only in the stylesheet of
`helix-shell`, so an app on `helix-ui` and `helix-desktop` alone had no font token, and Helix stylesheets wrote their
own monospace stacks. The font rule of the style guide ([ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md),
decision 3: a rule names its carrier) could hold only for apps with the shell.

## Options

1. New `--h-font-family-*` tokens, the `--helix-font-*` names kept as aliases.
2. Rename the `--helix-font-*` names to the tokens: breaks apps that read or override them.
3. Declare the `--helix-font-*` names in `tokens.css` too: a second naming scheme in the tokens.

For the demo: a section on the Misc demo page, or a demo route of its own.

## Decision

- Option 1: `fontFamily.sans` and `fontFamily.mono` in the semantic layer (type `FontFamilyTokens`), emitted as
  `--h-font-family-sans` and `--h-font-family-mono` in `tokens.css`. The shell's `--helix-font-sans` and
  `--helix-font-mono` are aliases of them, `--helix-font-display` stays an alias of `--helix-font-sans`. The change is
  additive, not breaking (taken while the owner was unavailable).
- No Helix stylesheet writes a literal font stack; the `styles.css` of helix-desktop gives the `body` the sans family
  in the `base` layer, below the font chosen in the settings.
- The Misc demo page carries the token demos instead of a new demo route (no new page registration for four small
  tokens).
- Not part of this: loading the Inter file in `helix-ui`, a display font token.

## Consequences

- An app overrides one token to change the family everywhere, also in the shell.
- An app that overrides a `--helix-font-*` name changes only what reads that name (shell globals and headings), not
  the Helix component styles, which read the tokens.
- The code editor's default font is now `--h-font-family-mono`; `--hx-code-font-family` still overrides it.
- `helix-shell` needs `tokens.css` of helix-ui for its font names, as it already does for its surfaces.
