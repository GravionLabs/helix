# ADR 0042: helix-flow package and its graph dependencies

- Status: Proposed
- Date: 2026-12-24
- Issues: #1724

## Context

poimen draws the run of an agent as a graph with `@foblex/flow` and `@dagrejs/dagre`, and partition needs the same. A new `projects/*/src/public-api.ts` and new external dependencies need a decision (`governance.adrPaths` in `.agents/config.json`).

## Options

- Put the component into helix-ui: rejected, every consumer of helix-ui would get the two graph libraries.
- An own canvas with zoom and pan instead of `@foblex/flow`: rejected, poimen already uses it and it is Angular native.
- `@dagrejs/dagre` as a peer: rejected, no app has to share or configure it; it is an implementation detail of the layout.
- The connection types of `@foblex/flow`: rejected, they route between two connectors only and draw a way back over the way forward.

## Decision

- Package `@gravionlabs/helix-flow` in `projects/flow`, prefixes `hx-` and `Hx`.
- `@foblex/flow` `^19.5.0` is a peer dependency, `@dagrejs/dagre` a dependency.
- The graph is read-only. The package places the nodes (dagre, on the ways that follow the flow) and routes the lines itself, with its own connection builder: ways back run in lanes of their own, a self loop beside its node.
- The component styles the elements of `@foblex/flow` with the Helix tokens, so an app adds no theme of that library.
- The package is not added to the publish lists of `ci.yml` until it exists on npm ([Releasing](../RELEASING.md#adding-a-package)).

## Consequences

- One flow view for poimen and partition; editing a graph is not part of the API.
- A new package to publish, and a major version of `@foblex/flow` to follow.
