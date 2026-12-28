---
name: add-a-page
description: Add a page to the Android254 website, or replace a "Coming soon" page with the real one. Use when asked to build a page from the roadmap, such as About, the sponsor pitch, the Code of Conduct or a form.
---

# Add a page

1. **Read the task** in its GitHub issue and `docs/roadmap.md`. If it needs text, a design or a decision that isn't there, stop and ask.
2. **Read the design.** Open the desktop and mobile frames, light and dark. Copy the wording exactly. Prices, people and numbers in Figma can be placeholders, so confirm them before using them.
3. **Build the content** in `app/features/<name>/`, from `app/ui` components. For long text with headings, use `Article`; `app/features/legal/terms-of-service.tsx` shows how.
4. **Add the route** in `app/routes/<name>.tsx`, with a `meta` function that calls `pageMeta(title, description)`. `app/routes/privacy.tsx` is a small example.
5. **Register it** in `app/routes.ts`, above the `plannedPages` line.
6. **Remove its entry** from `plannedPages` in `app/shell/navigation.ts`. Leaving it registers the same address twice.
7. **Check the links** in `primaryLinks` and `footerGroups` still point at it.
8. **Test it** in `tests/features/<name>/`: the heading, the content that matters, and each state.
9. **Look at it.** Use the `page-screenshots` skill and compare with Figma. Then try it with a keyboard, at 320px wide.
10. **Check it without JavaScript:** `curl -s localhost:5173/<path>` must contain the page's text.
11. Run `npm run check`, then update `docs/requirements.md`, the task's status in `docs/roadmap.md` and the table in `README.md`.
