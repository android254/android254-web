# Decisions

Choices that shape the website, newest first. Add one when a pull request settles something the next person would otherwise ask about. Brand and app decisions are in the [app's decisions](https://github.com/android254/android254-app/blob/main/docs/decisions.md).

## 2026-12-29 · One calendar that people subscribe to

- **Decision:** published meetups go into a calendar feed, which organisers add to their calendar app once.
- **Why:** new meetups and changes show up by themselves, in Google, Apple and Outlook calendars, without asking anyone for access to their calendar.
- **Tradeoff:** the calendar app decides when to look for changes, which can take a few hours.

## 2026-12-28 · Sign-in with GitHub only

- **Decision:** the website signs people in with GitHub, the same as the app.
- **Why:** members keep one account, and it matches the designs.
- **Tradeoff:** sponsors and donors need a GitHub account to use the forms. The sponsor pitch can still give an email address.

## 2026-12-26 · Hosted as `www` on a workers.dev address

- **Decision:** the site is live at `www.android254.workers.dev` until we have a domain.
- **Why:** the app and the store listings need a working address before 8 January.
- **Tradeoff:** the app, its docs and the store listings must be updated when the domain changes.

## 2026-12-26 · One app framework for the whole site

- **Decision:** React Router with server rendering, on Cloudflare Workers.
- **Why:** most of the plan is an app: sign-in, forms, an organiser dashboard and a live display. Finished HTML from the server also keeps public pages readable without JavaScript.
- **Not picked:** Astro, which suits mostly static sites.

## 2026-12-26 · The app repo owns the backend

- **Decision:** the website uses the app's Supabase project. Migrations and functions stay in `backend/` in the app repo.
- **Why:** members have one account, and a talk sent from either place is the same talk. One repo changing the database avoids conflicts.
- **Tradeoff:** some website tasks need a pull request in the app repo first.
