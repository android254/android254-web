# Android254 website

React Router and TypeScript on Cloudflare Workers, sharing the Android254 app's Supabase backend and design system. These rules apply to every agent and subagent working in this repo.

## Before you start

- Read `docs/architecture.md`, then the task's section in `docs/roadmap.md`.
- `CONTRIBUTING.md` has the branch, pull request, writing and accessibility rules. They apply to you too.
- File-specific rules are in `.claude/rules/`, and step-by-step guides are in `.claude/skills/`.

## Git

- No AI attribution in commits, pull request titles, descriptions or review comments: no `Co-Authored-By` trailers for AI tools, no "Generated with" lines and no other mention of Claude.
- Commit, push, merge or deploy only when the user asks.

## Design

- Figma decides layout and wording. Match it exactly, and ask before adding anything it doesn't show.
- Look in `app/ui` before writing a component. Extend one that nearly fits.

## Backend

- Never change the database from this repo. Migrations and functions live in `backend/` in android254-app, which has its own rules.
- Use local or staging Supabase, never production. Never add a `service_role` key.
- No addresses or keys in code. Values come from `.dev.vars` locally and from the environment in a deploy. Never print them.
- The site runs on the server, so call the backend from loaders and actions, not from the browser.

## Checks

- `npm run check` runs formatting, lint, types, tests and a build. Run it before saying a change is done.
- While working, run one part: `npx vitest run tests/<path>`, `npm run lint` or `npm run typecheck`.
- A dev server may already be running on port 5173. Reuse it, and don't stop one you didn't start.

## Docs

- Behaviour changed: update `docs/requirements.md` in the same pull request.
- Task started, finished, split or dropped: update `docs/roadmap.md`.
- Something was settled that the next person would ask about: add it to `docs/decisions.md`.
- Learned something agents should know: add it to the matching skill or rule.

## Big features

An issue is enough of a plan for most tasks. For a feature that spans several pull requests, such as Call for Speakers, plan it with the Donatello plugin in `.spec/`, as the app repo does.
