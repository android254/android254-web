---
name: deploy
description: Deploy the Android254 website to Cloudflare Workers by hand and check that it worked. Use when asked to deploy, release or update the live site, or when the live site shows old content or wrong values.
---

# Deploy

The commands are in `README.md` under "Deploying". This covers doing it safely.

**Ask before every deploy.** It changes the live site, and approval for one deploy doesn't cover the next.

1. **Start from `main`:** up to date, clean, and with CI passing on the latest commit.
2. **Check the sign-in:** `npx cf auth whoami`. If it's signed out, the user runs `npx cf auth login`.
3. **Load the values with the shell**, as the README shows. The file's values are quoted, and other ways of reading it send the quotes to the live site.
4. **Build, then do the dry run.** Check that the Worker is `www` and that every expected value is set, without quotes around it. Don't repeat the values to the user.
5. **Deploy**, using the same build.
6. **Check the live site:**
   - `/`, `/privacy`, `/terms` and `/delete-account` return 200, and an unknown address returns 404.
   - The change you deployed is there.

## When it goes wrong

- **Security (TLS) errors on a new address** can last a minute or so, until Cloudflare issues the certificate.
- **"Not found" on one computer only** is usually a remembered DNS answer. Try another network before changing anything.
- **A bad deploy:** tell the user, and offer to deploy the previous commit from `main`.
- **The address changed:** update `WEBSITE_URL` in the app's GitHub variables, the app's docs, this repo's README and the store listings.
