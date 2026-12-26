# Architecture

The site follows the same ideas as the Android app: small layers, one job per file, and dependencies that only point one way.

| Layer          | What goes in it                                                | Can import           | In the Android app         |
| -------------- | -------------------------------------------------------------- | -------------------- | -------------------------- |
| `app/core`     | Configuration, Supabase, theme choice, metadata. No components | Nothing in `app`     | `core/domain`, `core/data` |
| `app/ui`       | Design tokens and reusable components. No data or site content | Nothing outside `ui` | `core/ui`                  |
| `app/features` | One folder per feature, such as Call for Speakers              | `core`, `ui`         | `feature/*`                |
| `app/shell`    | What surrounds every page: top bar, menu, footer, navigation   | `core`, `ui`         | `shared`                   |
| `app/routes`   | One file per page. Loads data and renders it                   | Everything           | `XRoute`                   |

ESLint enforces the "Can import" column, so a wrong import fails CI. `app/features` doesn't exist yet. Create it with the first feature.

## Conventions

- **Routes stay thin.** Loaders, actions and `meta` live in the route. Once a page has real UI or logic, move that to `app/features/<name>`.
- **Server code** goes in `*.server.ts` files, which React Router keeps out of the browser bundle.
- **Styles** sit beside their component as `<component>.module.css`. Only the reset, type styles and page width are global, in `app/ui/base.css`.
- **`ui` components take no `className`.** A parent that needs to place or hide one wraps it. Two classes on one element would leave the result to stylesheet order, which differs between dev and production.
- **Colours and sizes** come from `app/ui/tokens.css`. Light and dark values are defined together there.
- **Reuse first.** Check `app/ui` before writing a new component, and extend one if it nearly fits.
- **Tests** mirror the `app` folders under `tests/`, and check results rather than how they were produced.
