# Contributing

## Setup

You need Node (the version in [`.nvmrc`](.nvmrc)) and [pnpm](https://pnpm.io) (the version in the `packageManager` field of [`package.json`](package.json)). The Rust crate `tauri-plugin-helix` also needs the toolchain in [`rust-toolchain.toml`](rust-toolchain.toml).

```bash
pnpm install
pnpm start          # build the libraries and serve the demo app
```

Before you open a pull request:

```bash
pnpm format:check   # pnpm format fixes it
pnpm lint
pnpm test:ci
pnpm build
```

The other commands are listed in the [README](README.md#development).

## Issues

Start from an issue: bugs and planned work are described there first. The issue forms set the type, the title and the label; [Issue conventions](.github/ISSUE_CONVENTIONS.md) has what is particular to this repository.

## Branches

- Create your branch from `release/next` and name it `<type>/<issue>-<slug>`, for example `fix/123-dialog-focus`. `<type>` is the Conventional Commit type.
- Open the pull request into `release/next`.
- `main` changes only through the release pull request from `release/next`. A push to `main` publishes the packages ([Releasing](docs/RELEASING.md)).

## Commits

Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(ui): …`, `fix(shell): …`, `docs: …`. They matter twice:

- the release job computes the next version from them (`fix` and `perf` raise the patch, `feat` the minor, `!` or a `BREAKING CHANGE:` footer the major), see the [versioning policy](docs/RELEASING.md#versioning-policy);
- [git-cliff](cliff.toml) writes the [changelog](CHANGELOG.md) from them. Do not edit `CHANGELOG.md` by hand; `pnpm changelog` regenerates it.

## Guides

- [File structure conventions](docs/CONTRIBUTING-file-structure.md)
- [Design System](docs/CONTRIBUTING-design-system.md)
- [UX style guide](docs/styleguide/STYLEGUIDE.md)
- [Architecture decision records](docs/adr/README.md)

## Security

Do not report a vulnerability in a public issue; see [SECURITY.md](SECURITY.md).
