# AI usage

Changes in this repository are made with an AI coding agent (Claude Code) working on tasks set by the owner. The owner sets the tasks and decides what gets merged. Commits made by the agent carry a `Co-Authored-By: Claude …` trailer, and its pull requests end with a "Generated with Claude Code" line; both are visible in `git log` and on GitHub.

## Workflow

1. **A task is a prompt.** The owner writes a prompt: goal, branch name, the files the agent may change ("boundaries"), what "done" means (for example, "CI is green"), and the rules on top of the conventions.
2. **One task, one branch, its own files.** Several agents can work at the same time, each in a separate copy of the repository (a git worktree) and its own branch named by the convention (`feat/…`, `fix/…`, `chore/…`, `docs/…`). Boundaries are drawn so that no two parallel tasks touch the same files.
3. **Changes come as a pull request.** The agent commits in small steps with imperative English messages, pushes the branch and opens one PR to `main`. It does not merge it and does not touch other branches or PRs.
4. **CI checks the PR.** Type-check, lint, format check and tests (see [strategy](strategy.md#ci-and-reports)).
5. **The owner merges.** Every merged PR in the history was merged by the owner, not by an agent.

## Safeguards

The agent is not trusted blindly; the repository is set up so mistakes are caught mechanically:

| Safeguard            | How it works                                                                                                                                                                                                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLAUDE.md`          | Loaded into every Claude Code session. It gives the commands, the monorepo layout, the rules for changing the app and the commands that must not run without consent (DB reset). It includes `docs/conventions.md`.                                                                                                                   |
| Conventions + ESLint | [`conventions.md`](conventions.md) marks the rules ESLint enforces with **(lint)**: imports only from `@fixtures`, no `new`, no locators or `page.goto()` in tests, no `.first()/.last()/.nth()` in page objects, explicit types and access modifiers. Husky runs lint-staged and type-check on every commit, and CI runs them again. |
| Zod contract         | Every API response is validated by Zod, and response schemas use `z.strictObject`. If an agent changes an endpoint and forgets the schema (or the other way round), tests fail with a `ContractError`, not silently.                                                                                                                  |
| Seeded bugs          | Each bug in `app/src/lib/bugs.ts` has a test that must fail when the bug is on. A test that passes against the buggy app does not catch anything, which shows up in the manual `Buggy` workflow.                                                                                                                                      |
| CI                   | Runs on every PR with the same checks for every change, whoever made it. A task counts as done only when CI on its PR is green.                                                                                                                                                                                                       |
| Owner merges         | No agent merges its own PR; the owner merges from GitHub.                                                                                                                                                                                                                                                                             |
