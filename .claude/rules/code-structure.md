---
paths: ["app/**", "workers/**", "tests/**"]
---

# Code structure

`docs/architecture.md` has the layers and what each may import. ESLint enforces them.

## Where code goes

- A route file has `meta`, `loader`, `action` and one component that renders. Move real UI or logic to `app/features/<name>`.
- Features never import each other. Shared UI moves down to `app/ui`, and shared logic to `app/core`.
- Code that must not reach the browser goes in a `*.server.ts` file.
- One job per file, named for what it does, in full words.

## Data

- Load data in a `loader` and change it in an `action`. Don't fetch in `useEffect`.
- Create a Supabase client per request with `createSupabase`, and return its `headers` with the response. Without them, refreshed sessions are lost.
- Never keep request or member data in a module-level variable. Workers share those between visitors.
- An expected failure, such as a field error, is returned as data. Throw a `Response` for a page that can't be shown, such as a 404.
- Check every submitted field on the server, even when the browser checks it too.
- Check who may see a page in its loader. Hiding a link isn't access control.

## TypeScript

- No `any`, and no `as` to silence an error.
- Export only what another file uses.

## Comments

- Write one only when the code can't say it, such as why an odd workaround is needed.

## Tests

- Tests mirror `app/` under `tests/`.
- Check results: text and roles on the page, or returned values. Don't check class names or that an internal function was called.
- Find elements by role and name, as `tests/shell/shell.test.tsx` does.
