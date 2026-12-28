# Requirements

What the website does today. Update this file in the same pull request as any change in behaviour. What comes next is in [roadmap.md](roadmap.md).

## Every page

- The server sends the finished page, so its content shows with JavaScript turned off.
- Works from 320px wide without sideways scrolling. With text alone at 200%, pages are still too wide on both desktop and mobile ([#37](https://github.com/android254/android254-web/issues/37)).
- Has one `h1`, a page title, a description and a link preview.
- The first stop for the keyboard is "Skip to content".
- Unknown addresses return a 404 page in the site's layout.

## Theme

- Follows the system's light or dark theme until the visitor chooses one.
- The choice is kept in a `theme` cookie for a year. Choosing "System" deletes it.

## Navigation

- The top bar stays in view and links to About, Sponsors, Call for Speakers and Donate. On small screens they move into a menu.
- The footer has Community, Get involved and Legal links.
- "Get the Android app" links to Google Play once `PLAY_STORE_URL` is set. Until then it says "Coming soon".
- Pages that are linked but not built show "Coming soon". They're listed in `plannedPages` in `app/shell/navigation.ts`.

## Sign-in

- Members sign in with GitHub, on the same account as in the app. The sign-in page isn't built yet ([#48](https://github.com/android254/android254-web/issues/48)), so nothing on the site starts a sign-in.
- A form sent to `/auth/github` starts sign-in, and one sent to `/auth/sign-out` signs out. Both take the page to return to as `returnTo`, and refuse forms sent from another site.
- GitHub returns people to `/auth/callback`, then they go back to the page they came from. An address on another site is ignored, and they go to the home page.
- Cancelling on GitHub goes back to the page they came from. If sign-in fails, a page says so.
- The session is kept in cookies that scripts can't read, and are only sent over HTTPS on the live site. Signing out ends it on this browser only, so the app stays signed in.
- The live address and `http://localhost:5173` are the only ones staging returns to. Another port won't work.

## Legal pages

- `/privacy`, `/terms` and `/delete-account` cover both the app and the website.
- While the effective date or the usage data period in `app/features/legal/details.ts` is missing, the pages show a note in its place and ask search engines not to list them.
- `/code-of-conduct` covers events, the app, the website and online community spaces, and says how to report a problem.
- Account deletion explains the steps in the app first, then how to ask by email.
- The site doesn't store deletion requests.

## Data

- Only sign-in and sign-out use Supabase.
- The live site is built with staging values.
