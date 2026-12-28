# Roadmap

What we're building, in what order, and what each task is waiting for. This file is the source of truth for the plan; GitHub issues track the work.

The app comes first until its release, so only milestone 1 has a date.

## How to pick a task

1. Choose a task marked **Ready** from the earliest open milestone.
2. Assign yourself its GitHub issue. If it has none yet, open one with the task's number and name.
3. Follow [CONTRIBUTING.md](../CONTRIBUTING.md). One task is one pull request.

| Status             | Meaning                                                       |
| ------------------ | ------------------------------------------------------------- |
| **Ready**          | Can start now                                                 |
| **After** a number | Can start once that task is merged                            |
| **Needs …**        | Waiting for a decision, text, a design or access from someone |

Tasks marked **app repo** change `backend/` in [android254-app](https://github.com/android254/android254-app) and are done there, under that repo's rules.

## Milestones

| Milestone                        | Done when                                                            | Due        |
| -------------------------------- | -------------------------------------------------------------------- | ---------- |
| 1. Store-ready                   | Every page the app and the store listings link to is final           | 8 Jan 2027 |
| 2. Public pages                  | A visitor can learn who we are and how to sponsor, on our own domain | Not set    |
| 3. Sign-in and Call for Speakers | A speaker can submit a talk without the app                          | Not set    |
| 4. Sponsors and donations        | A company or donor can send a request                                | Not set    |
| 5. Organiser dashboard           | Organisers review everything in one place                            | Not set    |
| 6. Q&A room display              | A venue screen follows a live panel                                  | Not set    |

Milestones 2 and 3 don't depend on each other, so two people can work on them at the same time. So can 6, once its backend exists.

## 1. Store-ready

| #   | Task                                                                                                                                                                  | Status                         | Design                                                                                                                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 | Finish the legal pages: set the effective date and usage data period, which removes the draft notes ([app #6](https://github.com/android254/android254-app/issues/6)) | Needs both values              | [Privacy](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=500-3370) · [Terms](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=500-3157) · [Deletion](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=500-3745) |
| 1.2 | Read through the privacy policy and terms before release                                                                                                              | Needs a reviewer               | None                                                                                                                                                                                                                                                                                                  |
| 1.3 | Code of Conduct page, using the same `Article` layout as the legal pages. The app's Welcome screen links to it                                                        | Needs text from the organisers | Not drawn, [#5](https://github.com/android254/android254-web/issues/5)                                                                                                                                                                                                                                |

## 2. Public pages

| #    | Task                                                                                                                                                  | Status                                                 | Design                                                                                                    |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| 2.1  | About us: hero, numbers, what we do, get involved, contact                                                                                            | Ready, but the organisers must confirm the numbers     | [About us](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=498-2364)         |
| 2.2  | About us: next meetup card, from the public events endpoint                                                                                           | After 2.1                                              | [About us](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=498-2364)         |
| 2.3  | About us: photo gallery, starting with its empty state                                                                                                | After 2.1. Photos of people need their consent         | [PhotoGallery](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=511-8161)     |
| 2.4  | About us: organisers and partners                                                                                                                     | After 2.1. Needs consent from each person listed       | [OrganizerMarquee](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=511-8353) |
| 2.5  | Sponsor pitch, with an email link until the form in 4.3 exists                                                                                        | Ready                                                  | [Sponsor pitch](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=498-2664)    |
| 2.6  | Sponsor tiers                                                                                                                                         | Needs the tiers decided. The design's are placeholders | [Sponsor tiers](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=498-2982)    |
| 2.7  | Our sponsors page                                                                                                                                     | Needs a design                                         | Not drawn, [#7](https://github.com/android254/android254-web/issues/7)                                    |
| 2.8  | Finish the home page. Today it has a headline and two buttons                                                                                         | Needs a design                                         | Not drawn, [#6](https://github.com/android254/android254-web/issues/6)                                    |
| 2.9  | Our own domain, then update the app's `WEBSITE_URL` and the store listings                                                                            | Needs a decision and a buyer                           | None                                                                                                      |
| 2.10 | Deploy automatically on merge, with a preview link on each pull request                                                                               | Needs a Cloudflare token in GitHub                     | None                                                                                                      |
| 2.11 | Accessibility and browser check of every public page, and fix what it finds. Known: with text alone at 200%, pages are too wide on desktop and mobile | After 2.1 and 2.5                                      | [Keyboard focus](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=507-7773)   |

## 3. Sign-in and Call for Speakers

A talk sent from the website is saved in the same place as one sent from the app, so members see it in both.

| #   | Task                                                                                                                 | Status            | Design                                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1 | **App repo:** allow sign-in to return to the website, locally and on staging                                         | Ready             | None                                                                                                                                                                                                |
| 3.2 | Form components in `app/ui`: button, text field, option card, chip, step indicator, note                             | Ready             | [Form](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-460)                                                                                                        |
| 3.3 | GitHub sign-in and sign-out, the signed-in top bar and the sign-in page. Update the privacy policy's cookies section | After 3.1 and 3.2 | [Sign in](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-189) · [WebTopBar](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=491-141) |
| 3.4 | Talk form structure: steps, progress and saving a draft                                                              | After 3.3         | [Call for Speakers](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-76)                                                                                            |
| 3.5 | Step 1: the pitch                                                                                                    | After 3.4         | [Step 1](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-460)                                                                                                      |
| 3.6 | Step 2: content                                                                                                      | After 3.4         | [Step 2](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-672)                                                                                                      |
| 3.7 | Step 3: experience                                                                                                   | After 3.4         | [Step 3](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-861)                                                                                                      |
| 3.8 | Step 4: materials                                                                                                    | After 3.4         | [Step 4](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-1043)                                                                                                     |
| 3.9 | Submit, field errors from the backend, and the submitted page                                                        | After 3.5 to 3.8  | [Submitted](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=493-1419)                                                                                                  |

## 4. Sponsors and donations

| #   | Task                                                                               | Status                                         | Design                                                                                                                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1 | Decide where sponsor money and gifts are paid                                      | Needs a decision                               | None                                                                                                                                                                                                                                                                                               |
| 4.2 | **App repo:** store sponsor requests and gifts, with a review and a payment status | After 4.1                                      | None                                                                                                                                                                                                                                                                                               |
| 4.3 | Sponsor form, its errors and success page                                          | After 2.6, 3.3 and 4.2                         | [Form](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=496-1562) · [Errors](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=496-1952) · [Success](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=496-2259) |
| 4.4 | Donation form and success page                                                     | After 3.3 and 4.2                              | [Form](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=496-2795) · [Success](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=496-3037)                                                                                                   |
| 4.5 | Google sign-in, for sponsors and donors without GitHub                             | Needs a decision. The designs show GitHub only | Not drawn, [#8](https://github.com/android254/android254-web/issues/8)                                                                                                                                                                                                                             |
| 4.6 | Update the privacy policy for sponsor and donor details                            | After 4.2. Merge before 4.3 and 4.4            | None                                                                                                                                                                                                                                                                                               |

## 5. Organiser dashboard

| #   | Task                                                                            | Status                                                | Design                                                                                                                                                                                             |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1 | Design the Talks and Gifts tabs, a submission's details and changing its status | Needs a designer                                      | Not drawn, [#9](https://github.com/android254/android254-web/issues/9)                                                                                                                             |
| 5.2 | **App repo:** let organisers read every submission and change its status        | After 4.2 for sponsors and gifts. Talks can start now | None                                                                                                                                                                                               |
| 5.3 | Organiser-only pages. Everyone else gets the 404 page                           | After 3.3                                             | None                                                                                                                                                                                               |
| 5.4 | Sponsors tab: table, search and mobile cards                                    | After 4.3, 5.2 and 5.3                                | [Desktop](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=498-3345) · [Mobile](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=507-7858) |
| 5.5 | Talks tab                                                                       | After 5.1, 5.2 and 5.3                                | Not drawn                                                                                                                                                                                          |
| 5.6 | Gifts tab                                                                       | After 4.4, 5.1, 5.2 and 5.3                           | Not drawn                                                                                                                                                                                          |
| 5.7 | Submission details and changing a status                                        | After 5.1 and 5.4                                     | Not drawn                                                                                                                                                                                          |

## 6. Q&A room display

A read-only page for the venue screen. Nobody operates it: it follows the moderator's phone.

| #   | Task                                                                    | Status            | Design                                                                                                  |
| --- | ----------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------- |
| 6.1 | **App repo:** panel questions, votes and the current question           | Needs an owner    | None                                                                                                    |
| 6.2 | The page in every state, from sample data                               | Ready             | [Room display](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=2658-15879) |
| 6.3 | Live updates, and a clear sign when the connection is lost              | After 6.1 and 6.2 | [Reconnecting](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=2659-14421) |
| 6.4 | QR code that opens this panel's Q&A in the app, or the store without it | After 2.9 and 6.1 | [Before start](https://www.figma.com/design/DsYW3jrxkn1IyYGIQKwstT/Kotlin-Kenya-app?node-id=2659-14311) |

## Working agreements

- **The backend stays in the app repo.** Two repos never change the same database.
- **Never show sample data on the live site.** A page waiting for real data stays out of the navigation.
- **Plans change here first.** A pull request that adds, drops or finishes a task updates this file.
- **Finished tasks are marked Done**, with the pull request number, and `docs/requirements.md` says what the site now does.

## Risks

| Risk                                                 | What we do about it                                                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| The domain changes after the stores have our links   | Settle 2.9 early. Until then, keep the `workers.dev` address working                          |
| The privacy policy falls behind what the site stores | Tasks that store something new update the policy in the same pull request, or before it       |
| The app release needs everyone's time                | Milestones 2 to 6 have no dates, and each task is small enough to pause between pull requests |
