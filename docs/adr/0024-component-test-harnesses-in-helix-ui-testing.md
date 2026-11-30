# ADR 0024: Component test harnesses in `@gravionlabs/helix-ui/testing`

- Status: proposed
- Date: 2026-11-29
- Issues: #1313, #1226
- Builds on: [ADR 0011](0011-hx-field-wiring-context-and-error-visibility.md)

## Context

Apps test components built on `@gravionlabs/helix-ui` through the DOM. Helix ships no harnesses, so every app
re-implements how to open an `hx-select`, toggle an `hx-switch` or read the error of an `hx-field`, and its tests
break when the DOM of a component changes.

## Options

1. Angular CDK component harnesses (`@angular/cdk/testing`).
2. Testing Library queries and helpers per component.
3. No harnesses: the docs describe the DOM to query.

## Decision

Option 1. `@angular/cdk` is already a peer dependency, the harnesses run in TestBed and in the other CDK
environments, and apps know the pattern and its names from Angular Material. Testing Library would be a new
dependency of every app and gives no type per component.

- The harnesses are in a secondary entry point `@gravionlabs/helix-ui/testing` (`projects/ui/testing/`,
  `public_api.ts`, the layout of `chart/` and `validators/`), so that apps load them in their tests only.
- Conventions: a harness extends `ComponentHarness`; `static hostSelector` is the component selector;
  `static with(options)` returns a `HarnessPredicate` with the filters of `Hx<Name>HarnessFilters extends
  BaseHarnessFilters`; names `Hx<Name>Harness`, file `<name>-harness.ts` with its spec next to it.
- A harness reads the DOM by role, ARIA attribute and the documented `hx-*` classes only and never imports a
  component class from `projects/ui/src`: the entry point does not bundle the components. Specs import the
  components relatively and use `TestbedHarnessEnvironment`.
- Content in a CDK overlay is located with `documentRootLocatorFactory()`.
- Every harness is exported from `public_api.ts` and documented in `docs/components/testing.md`.
- The harnesses: `hx-field` (first, because the others are found inside a field with `getHarness`), `hx-select`,
  `input[hx-switch]`, `input[hx-checkbox]`, `button[hx-button]`, `hx-select-button`, `hx-toggle-button`,
  `hx-dialog`, `hx-message`, `hx-list` / `hx-list-row`.
- Publishing the entry point (`exports` in `projects/ui/package.json` and the path in `tsconfig.json`) is a separate,
  interactive PBI (#1320), because the package manifest is a protected path that a person changes.

## Consequences

- Apps can replace their own DOM helpers with the harnesses once #1320 publishes the entry point.
- The documented `hx-*` classes and ARIA attributes a harness reads become part of the contract of a component:
  renaming one needs the harness changed in the same pull request.
- The harness specs run with `ng test ui`, next to the component specs.
- The spec of the form patterns demo (`apps/helix-demo`, `form-patterns-demo.spec.ts`) is the reference use of the
  harnesses, the one apps copy from.
