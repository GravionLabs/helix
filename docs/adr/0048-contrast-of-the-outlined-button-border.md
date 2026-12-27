# ADR 0048: the contrast of the outlined button border

- Status: Proposed
- Date: 2026-12-27
- Issues: #1786

## Context

An outlined button has no background, so its border is what marks it as a control (WCAG 2.2, 1.4.11, asks for 3:1). The border was hardly seen on a dark card. The tokens of the button change (`governance.adrPaths`), and every app looks different.

## Options

- Only raise the dark `primary` step: rejected, the light borders and the other severities stay below 3:1.
- `600` in light and `500` in dark: rejected, below 3:1 for yellow in light and for `noir` in dark.
- The same hue step for the neutral severities: rejected, `secondary` would look like `contrast` in light.

## Decision

- `primary`, `success`, `info`, `warn`, `help` and `danger` take their hue's step `700` in light and `400` in dark.
- `secondary` takes the step of its text (`surface.500` in light, `surface.400` in dark), `plain` the same border; `contrast` keeps `surface.700` in light and takes `surface.400` in dark.
- A test holds every outlined severity at 3:1 on the panel, card and overlay surfaces, for every primary color.

## Consequences

- Outlined buttons look stronger in every app; in light the colored severities have a border darker than their text.
- A theme that overrides the border tokens, the primary scale or the surfaces keeps the contrast itself.
