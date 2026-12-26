# Android254 website

The website for people who don't have the Android254 app: public pages, Call for Speakers, sponsors and donations. The app lives in [android254-app](https://github.com/android254/android254-app).

React Router 8 (framework mode), TypeScript, Supabase, Cloudflare Workers.

## Run it

```sh
nvm use                          # Node 24
npm install
cp .dev.vars.example .dev.vars   # then fill it in
npm run dev                      # http://localhost:5173
```

| Command           | What it does                                          |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Dev server, running in the Workers runtime            |
| `npm run preview` | Builds, then serves the production build locally      |
| `npm run check`   | Everything CI runs: format, lint, types, tests, build |

## Rules

- **Supabase:** localhost uses the local stack or staging, never production. Schema changes and functions belong in `android254-app/backend`, not here.
- **Secrets:** only the publishable key is used here. Never add the `service_role` key.
- **Colours:** use the variables in `app/styles/tokens.css`, never raw hex. They mirror the app's theme.
- **New page:** add its route to `app/routes.ts` and remove it from `plannedPages` in `app/lib/navigation.ts`.
- **Without JavaScript:** public pages must still show all their content.

## Designs

[Web page in Figma](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=491-30)
