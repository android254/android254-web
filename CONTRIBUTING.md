# Contributing

Thanks for helping build the Android254 website. You can take one task and finish it without knowing the rest of the site.

| Read this                                                                                              | For                                          |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| [docs/roadmap.md](docs/roadmap.md)                                                                     | The plan, and which tasks are ready          |
| [docs/architecture.md](docs/architecture.md)                                                           | Where code goes and which layer imports what |
| [docs/requirements.md](docs/requirements.md)                                                           | What the site does today                     |
| [docs/decisions.md](docs/decisions.md)                                                                 | Why things are the way they are              |
| [Figma, Web page](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=491-30) | The design, which decides layout and wording |
| [Brand guide](https://github.com/android254/android254-app/blob/main/docs/brand.md)                    | Name, logo, colours and type                 |

## Taking a task

1. Pick an issue that isn't assigned, labelled `blocked` or waiting for another issue, and assign yourself. For an epic, pick one of its sub-issues.
2. Set up the project with the [README](README.md#getting-started).
3. Branch from `main`: `<type>/<short-description>`, such as `feat/about-page`.
4. Build it, then run `npm run check`.
5. Open a pull request with `Closes #<issue>` in the description.

If a task is too big for one small pull request, split it into sub-issues first. If the design doesn't cover something you need, ask on the issue before adding it.

## What we expect

- **Match the design:** layout and wording come from Figma, in light and dark, at desktop (1280) and mobile (360) sizes.
- **Reuse first:** look in `app/ui` before writing a component, and extend one if it nearly fits.
- **Tokens only:** colours and sizes come from `app/ui/tokens.css`.
- **Works without JavaScript:** public pages show all their content, and forms submit.
- **Accessible:** everything works with a keyboard, has a visible focus and a name for screen readers, and fits at 320px wide and 200% text size.
- **Tests check results:** what's on the page or what a function returns, not how it was done.
- **Docs stay true:** update `docs/requirements.md` when behaviour changes, and the task's status in `docs/roadmap.md`.

## Writing

The voice is a friendly organiser at the meetup door: warm, direct and local.

- Use sentence case. Only small overlines are in capitals.
- Buttons say what happens: "Submit a talk", not "Submit" or "Click here".
- Errors say what failed, then what to do next.
- Write dates as `Sun, 24 Jan · 9:30 AM EAT` and money as `KES 1,500`.

## Pull requests

The title is `<emoji> <type>(<scope>): <summary>`, for example `✨ feat(about): add the photo gallery`. Leave out the scope when none fits.

| Emoji | Type       | Use for                             |
| ----- | ---------- | ----------------------------------- |
| ✨    | `feat`     | New feature or behaviour            |
| 🐛    | `fix`      | Bug fix                             |
| 💄    | `ui`       | Styling only                        |
| ♻️    | `refactor` | Same behaviour, different code      |
| ✅    | `test`     | Tests only                          |
| 📝    | `docs`     | Documentation                       |
| 👷    | `ci`       | Workflows                           |
| ⚡    | `perf`     | Speed                               |
| 🔧    | `chore`    | Tooling, dependencies, housekeeping |

- **Always include steps to test**, with the result a reviewer should see.
- **Design changes need screenshots** in light and dark, at both sizes. `node scripts/screenshots.ts /your-page` takes all four.
- **The `check` job must pass** before merging.
- **Squash and merge**, then delete the branch.
- **No AI attribution** in commits, titles or descriptions. AI tools are welcome, but you own the work.

## Backend and secrets

- Database and API changes go in [android254-app](https://github.com/android254/android254-app), under `backend/`. Read its README first.
- Use local or staging Supabase, never production.
- Only the publishable key belongs here. Never add a `service_role` key.
- Real values go in `.dev.vars`, which git ignores. Keep them out of code, issues, pull requests and screenshots.
