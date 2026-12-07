# Issue Conventions

This document defines how issues are structured, titled, labeled and linked in this repository. The source of truth
is the `github-issue` skill of [GravionLabs/skills](https://github.com/GravionLabs/skills) (its `SKILL.md` and
`references/`); this page is the short form for people. When the two differ, the skill wins.

## Hierarchy

```
Objective      (across repositories; a person closes it)
└── Epic
    └── Feature
        └── PBI (Product Backlog Item)

Bug
```

- An **Objective** states an outcome across repositories and links Features or Epics, also of other repositories of
  the same owner. A person closes it, no skill does. It has no milestone.
- An **Epic** groups related Features toward one larger outcome. It has no milestone.
- A **Feature** groups the PBIs that deliver one capability. It is the unit of the roadmap: **a Feature carries the
  milestone** it is planned into, or none.
- A **PBI** is a shippable increment that fits one session and one pull request. It gets its milestone **at merge**
  into `release/next`, never by hand.
- A **Bug** lives outside the hierarchy and may name a Feature or Epic in its text.

There are **no Task issues**. A PBI is the smallest issue; its steps are the code and the commits. Old `[Task]`
issues are still read and are closed together with their PBI. No document asks for a new one.

**Every issue is added to the [Helix project](https://github.com/users/GravionLabs/projects/6)** (Status `Backlog`
when new):

```bash
gh project item-add 6 --owner GravionLabs --url https://github.com/GravionLabs/helix/issues/<number>
```

## Titles and labels

| Type      | Label       | Title convention     |
| --------- | ----------- | -------------------- |
| Objective | `objective` | `[Objective] <name>` |
| Epic      | `epic`      | `[Epic] <name>`      |
| Feature   | `feature`   | `[Feature] <name>`   |
| PBI       | `pbi`       | `[PBI] <name>`       |
| Bug       | `bug`       | `[Bug] <symptom>`    |

The title of a PBI or Bug continues with the conventional type, as in `[PBI] feat(app): zoom service`. The issue forms
in `.github/ISSUE_TEMPLATE/` pre-fill the prefix and the label. Commits and PR titles stay conventional
(`feat: …`, `fix: …`, `chore: …`) and end with the issue number.

Readiness labels: `needs-refinement` (a new PBI until `planner refine` checked it), `needs-decision` (an open
question for a person), `ready` (accepted for unattended work; only the owner sets it, through `refine`),
`interactive` (a person does the work, the loop skips it). Area labels (`library`, `demo`, `design-system`, …) may be
added on top of the type label.

## Linking rules

Parents and children are linked with **native GitHub sub-issues**, never with a checklist or a hand-kept list in the
parent body. The panel is the source of truth for progress; closing a child updates the parent.

```bash
# child_id is the issue's numeric database ID, not its number:
child_id=$(gh api repos/{owner}/{repo}/issues/<child-number> --jq .id)
gh api repos/{owner}/{repo}/issues/<parent-number>/sub_issues -X POST -F sub_issue_id="$child_id"
```

- The **first line of the body** names the parent: `Parent Feature: #N` (a PBI), `Parent Epic: #N` (a Feature).
- **Order** between PBIs is a native "blocked by" link, not text. A reference to a PBI of another repository that must
  ship first is a `Requires:` line (Objectives).
- Closing PRs reference the issue they resolve with `Closes #NNN`.

## The body of a PBI

A PBI body is written so a fresh session can implement it without exploring again:

| Section                   | Content                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `Parent Feature: #N`      | First line.                                                                                   |
| `## Overview`             | Why, in two or three sentences.                                                               |
| `## Current behavior`     | What is true today, stated as behavior.                                                       |
| `## Desired behavior`     | What is true afterwards, stated as behavior, not as steps.                                    |
| `## Acceptance Criteria`  | Testable checkboxes.                                                                          |
| `## Technical Notes`      | Files and symbols (never line numbers), `Tests: <seam>`, `Touches: <paths>`, protected paths. |
| `## Risk`                 | `Level: low\|medium\|high.` and the reason; the floor of the pull request's risk.             |
| `## Out of scope`         | What the PBI does not do.                                                                     |
| `Tier: <tier> — <reason>` | `fast`, `standard`, `strong` or `interactive`; the model tier of the session.                 |

A PBI is "ready" when `planner refine` accepted it and the owner set `ready`; any later edit of the body voids that.
A Bug has the same sections plus steps to reproduce or a failing test to write first.

## Milestones

A Feature is planned into one milestone (`M<nnn>`) or none, set with `/github-milestone assign`. A PBI or Bug gets its
milestone when it merges into `release/next`. An Epic or an Objective never has one. See the `github-issue` skill,
`references/milestones.md`.

## Fields per issue type

The issue forms in `.github/ISSUE_TEMPLATE/` define the fields. An issue created with `gh` (no form) uses the same
fields as `### <Label>` headings, in the same order.

| Form          | Fields                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `epic.yml`    | Goal, Scope and out of scope, Related spec/ADR                                                                         |
| `feature.yml` | Parent Epic, Goal, Acceptance criteria                                                                                 |
| `pbi.yml`     | Parent Feature, Overview, Current and Desired behavior, Acceptance criteria, Technical notes, Risk, Out of scope, Tier |
| `bug.yml`     | Steps to reproduce, Expected vs actual, Area                                                                           |

## Creating issues with `gh`

Normally `planner` creates issues from a plan (`github-issue`, `references/create-from-plan.md`). By hand:

```bash
# Feature under epic #10
url=$(gh issue create --label feature --title "[Feature] <name>" --body-file feature.md)
child_id=$(gh api repos/{owner}/{repo}/issues/${url##*/} --jq .id)
gh api repos/{owner}/{repo}/issues/10/sub_issues -X POST -F sub_issue_id="$child_id"
```
