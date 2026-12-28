# Android254 website

![Android254: events, talks, jobs and people for Kenya's Android and Kotlin developers](docs/brand/cover.png)

**Live at [www.android254.workers.dev](https://www.android254.workers.dev)**, on staging data for now.

The official website of Android254, East Africa's Android and Kotlin community. It introduces the community and its free monthly meetups, takes talk proposals, sponsorship requests and donations, and gives organisers one place to review them.

It shares its design system, accounts and Supabase backend with the [Android254 app](https://github.com/android254/android254-app).

## What's on the site

| Area             | What it covers                                                                | Status  |
| ---------------- | ----------------------------------------------------------------------------- | ------- |
| **Foundation**   | Home page, navigation, light and dark themes                                  | Built   |
| **Community**    | About us, our sponsors                                                        | Planned |
| **Legal**        | Privacy policy, terms of service, account deletion, code of conduct           | Draft   |
| **Get involved** | Call for Speakers, sponsorship and donations, with GitHub sign-in             | Planned |
| **Organisers**   | Dashboard for reviewing talks, sponsors and gifts, and tracking their payment | Planned |
| **Events**       | Big-screen display for live panel Q&A                                         | Planned |

The designs are on the [Web page in Figma](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=491-30).

## Brand

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/lockup-dark.png" />
  <img src="docs/brand/lockup-light.png" alt="Android254 logo and name" width="442" />
</picture>

The site follows the [Android254 brand guidelines](https://github.com/android254/android254-app/blob/main/docs/brand.md) for the name, logo, colours and type.

## Built with

- [React Router 8](https://reactrouter.com) and TypeScript, rendered on the server
- [Supabase](https://supabase.com) for accounts and data
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) for hosting

## Getting started

You need Node 24.

```sh
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Then open http://localhost:5173. The current pages work without any values in `.dev.vars`.

| Command           | What it does                                      |
| ----------------- | ------------------------------------------------- |
| `npm run dev`     | Starts the site locally and reloads as you edit   |
| `npm run preview` | Builds the production site and serves it locally  |
| `npm run check`   | Checks formatting, lint, types, tests and a build |
| `npm run format`  | Formats the code                                  |

## Deploying

Deploys are run by hand, from an up-to-date `main`. The build reads its values from the environment. This uses the staging values; load the file with the shell as shown, because its values are quoted.

```sh
npx cf auth login
set -a; . ~/.config/android254/staging-app.env; set +a
npm run build
npx cf deploy --dry-run --prebuilt   # check the values it lists
npx cf deploy --prebuilt
```

The Worker is named `www` and the Cloudflare account's `workers.dev` name is `android254`, which together make the address. If the address changes, update the `WEBSITE_URL` variable in the app's GitHub repository too.

## Project structure

```
app/
├── core/         Configuration, Supabase, theme and page metadata
├── ui/           Design tokens and reusable components
├── shell/        Top bar, menu, footer and navigation
└── routes/       One file per page
docs/             Roadmap, requirements, architecture and decisions
docs/brand/       Images used in this README
scripts/          Screenshots for pull requests
public/           Favicon and link preview image
tests/            Unit and component tests
workers/          Cloudflare Workers entry point
```

See [docs/architecture.md](docs/architecture.md) for how the layers fit together.

## Contributing

Each task in the [roadmap](docs/roadmap.md) is small enough for one person and one pull request. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

| Document                             | What it covers                      |
| ------------------------------------ | ----------------------------------- |
| [Roadmap](docs/roadmap.md)           | The plan, and which tasks are ready |
| [Requirements](docs/requirements.md) | What the site does today            |
| [Architecture](docs/architecture.md) | How the code is organised           |
| [Decisions](docs/decisions.md)       | Why things are the way they are     |
