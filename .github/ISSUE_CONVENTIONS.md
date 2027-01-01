# Issue Conventions

How issues are structured, titled, labeled and linked is defined by the `github-issue` skill of
[GravionLabs/skills](https://github.com/GravionLabs/skills) (its `SKILL.md` and `references/`). This page has only
what is particular to this repository.

- **Every issue is added to the [Helix project](https://github.com/users/GravionLabs/projects/6)** (Status `Backlog`
  when new):

  ```bash
  gh project item-add 6 --owner GravionLabs --url https://github.com/GravionLabs/helix/issues/<number>
  ```

- Area labels (`library`, `demo`, `design-system`, …) may be added on top of the type label.
- The issue forms in `.github/ISSUE_TEMPLATE/` pre-fill the title prefix and the type label and define the fields. An
  issue created with `gh` (no form) uses the same fields as `### <Label>` headings, in the same order.
