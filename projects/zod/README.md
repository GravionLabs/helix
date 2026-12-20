# @gravionlabs/helix-zod

Zod v4 adapter for Helix forms:

- **Dynamic forms** — `HelixDynamicForm` generates a validated form from one annotated Zod object schema, built on Angular's signal forms.
- **Reactive-forms validator bridge** — `HelixZodValidators.fromZod()` turns a Zod field schema into an Angular `ValidatorFn`.

Full documentation: [Helix Zod](https://gravionlabs.github.io/helix/HELIX-ZOD).

## Installation

```bash
npm install @gravionlabs/helix-zod zod
```

Peer dependencies: `@angular/core`, `@angular/common` and `@angular/forms` `>=22`, `@gravionlabs/helix-ui` `>=0.1.0`,
`@gravionlabs/helix-shell` `>=22`, `zod` `^4.6.6`.

## Development

```bash
pnpm ng build zod
pnpm ng test zod
```

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
