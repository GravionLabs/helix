# Design System

The Helix Design System is the look of Helix made browsable. It is generated from the repository, so it
shows the [Helix tokens](THEMING.md) and the components of `@gravionlabs/helix-ui` as the code defines them.

## What it holds

| Part       | Content                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| Tokens     | Colours for the light and the dark theme, plus spacing, radius, shadow and type                        |
| Brand book | What Helix is, how it writes, colour, surfaces, type, shape, density, focus, dark mode and iconography |
| Previews   | Static renditions of some `helix-ui` components, with their markup and CSS, guidelines and selector    |
| Fonts      | Inter (latin, variable); code uses the system monospace                                                |
| Mark       | The double strand, as a full-colour tile and in one ink                                                |

The previews are not running components: Helix is Angular, so the system has no runtime bundle. For the
behaviour of a component, use its [component page](components/README.md) and the
[live demo](https://gravionlabs.github.io/helix/demo/). The brand book lists what is not in the system yet.

## Who it is for

- **Designers**, who can look up colours, type and spacing and design with the same values as the code,
  without reading the repository.
- **AI tools**, which get the tokens, the brand book and the component markup as context, so that the screens
  they draft look like Helix.

Developers who build an application do not need it: start with [Getting started](GETTING-STARTED.md),
[Theming](THEMING.md) and the [UX style guide](styleguide/STYLEGUIDE.md).

## How to get access

- **Browse it:** the [Helix Design System](https://claude.ai/artifact/CYmYZ374LeKNVn6SLRaE8Q) on claude.ai.
  It is private to its owner until shared, so ask a maintainer to share it with you from the page's Share
  menu.
- **Build it yourself:** in a checkout of the [repository](https://github.com/GravionLabs/helix), the same
  files are written to `dist/design-system/`:

  ```bash
  pnpm install
  pnpm tokens:export
  pnpm design-system:build
  ```

The published copy is updated by hand, so it can be older than the repository.

## Change it

Do not change the look in the Design System: change the tokens or the components in the repository and
generate it again. How the files are generated, published and re-synced is described in
[Contributing to the Design System](CONTRIBUTING-design-system.md).
