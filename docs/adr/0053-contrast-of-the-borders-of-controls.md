# ADR 0053: the contrast of the borders of controls

- Status: Proposed
- Date: 2026-12-31
- Issues: #1818
- Supersedes: in part [ADR 0004](0004-surface-roles-dark-elevation-density-and-named-theme-presets.md), "Field borders
  stay a component token"

## Context

The border of a field (1.78:1 in light, 1.57:1 on a dark panel), the track of a switch that is off and a filled
`secondary` button (1.19:1) were hardly seen. WCAG 2.2, 1.4.11, asks 3:1 for what makes a control recognizable.
ADR 0048 raised the outlined button only. The theme audit left the field border to "decide per component". The tokens
change (`governance.adrPaths`), and every app looks different.

## Options

- A step per component: rejected, a new control misses it again.
- A fixed color: rejected, an application can choose among nine surface scales.
- A single scale step: rejected, `400` is below 3:1 in light, `500` below 3:1 on a dark card for some scales.

## Decision

- Two roles in `semantic.ts`, `border.control` and `border.control.hover`, mixed from `surface.400` and `surface.500`
  in light (hovered `surface.500`) and in dark (hovered `surface.400`). The component tokens only refer to them.
- They are the border of the form fields, the track of a switch that is off, the empty track and the handle of a
  slider, the group of toggle and select buttons and the border of a filled `secondary` button.
- The chosen option of a toggle or select button is filled up to its border. The raised segment inside it was made for
  a track without a border; inside one it looks like a patch behind the text.
- The dark handle of a switch that is off becomes `surface.900`, so it is seen on the new track.
- The invalid border of a field is `red.600` in light.
- Filled buttons in light: `info`, `success` and `warn` start at `700`, `help` and `danger` at `600`.
- One test lists the controls and holds the contrast, over the presets and the surface scales.

## Consequences

- Every app looks different; nothing moves. An app that overrides these tokens keeps its old look until it removes
  the override.
- A disabled control is exempt and keeps its look.
- A theme that overrides the role, the border tokens or the surfaces keeps the contrast itself.
- The text of a filled `secondary` button is a surface step and stays below 4.5:1 on some optional surface scales
  (hovered or pressed, dark); only the Helix surfaces are held.
