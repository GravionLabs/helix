# ADR 0025: A measure token for the line length of running text

- Status: Proposed
- Date: 2026-11-30
- Issues: #1243 (Feature #1242)

## Context

No token or class of Helix limited the line length, so the style guide
([ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md), decision 3: a rule names its carrier)
could not state the rule "line length is at most 80 characters" of its template.

## Options

1. One token `--h-measure-text` and a class `.hx-measure`.
2. A scale of measure tokens (narrow, text, wide), one per variant.
3. A literal `80ch` in every stylesheet that needs it.

## Decision

Option 1 (taken while the owner was unavailable): `measure.text = '80ch'` in the semantic layer (type
`MeasureTokens`), emitted as `--h-measure-text` in `tokens.css`; `80ch` is the value of the template rule. One token,
no per-size variants: `ch` already follows the font size of the element.

- `.hx-measure` (`max-inline-size: var(--h-measure-text)`) is in `styles.css` and `core.css` of helix-ui, in its own
  stylesheet `measure.scss`.
- The text of `hx-message` and the section description of `hx-settings-view` use the token.
- Not part of this: line length inside tables, code views and data grids.

## Consequences

- An app overrides one token to change the line length everywhere.
- A wide `hx-message` wraps its text after 80 characters; the message itself keeps its width.
