# Releasing

`CI / Publish` (`.github/workflows/ci.yml`) runs on every push to `main` and publishes eight packages
with `scripts/publish-packages.mjs`:

| Directory | Package                      |
| --------- | ---------------------------- |
| `ui`      | `@gravionlabs/helix-ui`      |
| `shell`   | `@gravionlabs/helix-shell`   |
| `zod`     | `@gravionlabs/helix-zod`     |
| `ag-grid` | `@gravionlabs/helix-ag-grid` |
| `app`     | `@gravionlabs/helix-app`     |
| `code`    | `@gravionlabs/helix-code`    |
| `lint`    | `@gravionlabs/helix-lint`    |
| `tauri`   | `@gravionlabs/helix-tauri`   |

A manual run of the workflow with `force-publish` publishes too. A package whose version is already on npm
is skipped, so a run that failed half-way is repaired by re-running the job: the rest is published and the
Release job tags the commit and creates the GitHub Release. Any other npm error still fails the job.

`projects/tokens` (`@helix/tokens`) is private and not published.

## The Rust crate

`tauri-plugin-helix` (`projects/tauri/crate`) has the version of the repository ([ADR 0036](adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)): `version` in `[workspace.package]` of the root `Cargo.toml`, repeated in the `tauri-plugin-helix` entry of `Cargo.lock`. In the repository it is a placeholder (`0.0.0`); the release job writes the real one and tags that commit, so the crate at tag `v<x>` has version `<x>`.

```sh
node scripts/set-crate-version.mjs 22.4.0   # or VERSION=22.4.0 node scripts/set-crate-version.mjs
```

The script changes exactly `Cargo.toml` and `Cargo.lock`, writes a pre-release (`22.4.0-rc.1`) unchanged, changes nothing when run twice, and exits non-zero without writing for a value that is not a semantic version. It fits the `version-command` of `GravionLabs/ci/versioning/gh-release`, which passes `VERSION`.

The crate is not published to a registry (not on crates.io). An app uses it as a Git dependency by tag:

```toml
tauri-plugin-helix = { git = "https://github.com/GravionLabs/helix", tag = "v22.4.0" }
```

## Adding a package

Do this on npmjs.com **before** the first merge to `main` that contains the package, or its publish
fails with `E404 … you do not have permission`:

1. Create the package (a first manual `npm publish --access public` by an org owner) or grant the CI
   access to the scope.
2. Settings → Trusted Publisher → GitHub Actions → owner `GravionLabs`, repo `helix`, workflow `ci.yml`.
3. Make `pnpm build:lib` write it to `dist/<directory>`.
4. Add its directory to the lists in `.github/workflows/ci.yml` (Set package versions, Publish packages)
   and to the table above.

## Retiring a package

When a package gets a new name, the old name ends with a notice, not with silence (example: `@gravionlabs/helix-desktop`, renamed to `@gravionlabs/helix-app`, [ADR 0036](adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)). Do this after the release that first publishes the new package (`npm view <new> version` prints a released version), as an owner of the npm organization:

1. Remove the old directory from the lists in `.github/workflows/ci.yml` and from the table above, so that the release no longer builds or publishes it.
2. Publish one last version that holds only a notice, so that the page of the package on npmjs.com shows it. It is a folder with a `package.json` (same `name`, a version one patch above the latest, `license`, `repository`, `homepage` pointing to the migration note) and a `README.md` that names the new package and links the migration note, for example `docs/MIGRATION-helix-app.md`. No code. Check it with `npm publish --dry-run`, then:

   ```sh
   npm publish --access public
   ```

3. Deprecate every version, the notice version included (`npm deprecate` without a version covers the versions that exist when it runs, so it comes after the publish):

   ```sh
   npm deprecate "@gravionlabs/helix-desktop" "Renamed to @gravionlabs/helix-app, see docs/MIGRATION-helix-app.md"
   ```

4. Check: `npm view @gravionlabs/helix-desktop deprecated` prints the message, and the page of the package shows the README with the new name.

npm does not let you remove the last version of a package after 72 hours, and it never lets you reuse a version number. A deprecation can be lifted with `npm deprecate "<package>" ""`.
