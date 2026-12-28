---
name: page-screenshots
description: Take full-page screenshots of the website in light and dark, at desktop (1280) and mobile (360) sizes, with scripts/screenshots.ts. Use when asked for screenshots, to compare a page with Figma, or to prepare images for a pull request.
---

# Page screenshots

`scripts/screenshots.ts` opens each page in a separate, hidden Chrome and saves four images to `build/screenshots/`. It uses no extra packages and doesn't touch the user's own browser.

1. **Have the site running.** Reuse the dev server on port 5173 if there is one: `curl -s -o /dev/null -w '%{http_code}' localhost:5173`. Otherwise run `npm run dev`.
2. **Take them:** `node scripts/screenshots.ts /about /privacy`. With no path it takes the home page.
3. **Look at all four images** before showing them, and compare each with its Figma frame.

| Setting       | Default                 | Use for                            |
| ------------- | ----------------------- | ---------------------------------- |
| `SITE_URL`    | `http://localhost:5173` | Another port, or the live site     |
| `CHROME_PATH` | Chrome's usual location | Another Chromium browser, or Linux |

- `build/` is ignored by git and emptied by `npm run build`. Copy anything worth keeping.
- The script fails if a page doesn't return 200 or is wider than the screen. Sideways scrolling is a bug, so fix the page.
- GitHub has no command for adding images to a pull request. Give the user the file paths to drag in, and don't commit screenshots.
- Never capture real members' details. Use sample data for signed-in pages.
