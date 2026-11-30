# ADR 0027: Scrollbar tokens for desktop apps

- Status: Proposed
- Date: 2026-11-30
- Issues: #1260 (Feature #1242)

## Context

Nothing in Helix set the width or color of a scrollbar, so WebKitGTK, WebView2 and WKWebView each drew their own, and
the style guide ([ADR 0008](0008-ux-style-guide-a-helix-base-guide-that-app-guides-extend.md), decision 3: a rule
names its carrier) could only say that the space a scrollbar takes differs.

## Options

1. Tokens that the helix-desktop stylesheet applies; web apps keep the browser's scrollbar.
2. Tokens that helix-ui applies to every app.
3. A style guide rule alone, with each app styling its scrollbars.

## Decision

Option 1 (taken while the owner was unavailable): `scrollbar.width = 'thin'` in the semantic layer and
`scrollbar.thumbColor` and `scrollbar.trackColor` from surface tokens in each color scheme (types `ScrollbarTokens`
and `ScrollbarColorTokens`), emitted as `--h-scrollbar-*` in `tokens.css`.

- Applied by the helix-desktop stylesheet only: a web app keeps the browser's native scrollbar.
- `thin` width on every web view, so the space a scrollbar takes is about the same across WebKitGTK and WebView2.
- The standard properties are inside `@supports (scrollbar-color: auto)`. Other web views get `::-webkit-scrollbar`
  rules with the same colors and the width `--h-space-2`.
- The rules are in the `base` layer, so `.hx-tab-scroller` keeps hiding its bar.

## Consequences

- An app changes the look by overriding the tokens on `:root`.
- `--h-scrollbar-width` changes nothing in a web view that takes the `::-webkit-scrollbar` rules.
- Overlay scrollbars of a system become bars that take layout space in a desktop app.
