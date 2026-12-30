# Requirements

What the website does today. Update this file in the same pull request as any change in behaviour. What comes next is in [roadmap.md](roadmap.md).

## Every page

- The server sends the finished page, so its content shows with JavaScript turned off.
- Works from 320px wide without sideways scrolling, also with text alone at 200%. The top bar then shows the menu button instead of its links, and takes a second row when it has to. The footer stays stacked until its columns fit.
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

## Home page

- `/` says what the community is, beside the next meetup in any chapter, drawn as a ticket: its date, place, seats left and first three talks with their speakers. Breaks are left out.
- With no upcoming meetup, or when it can't be loaded within three seconds, the ticket says "Date to be confirmed". It ends with "Your talk", which opens the call for speakers.
- "Join the community" opens sign-in. Members see "See all events" instead.
- The card shows how many are going, the seats left, and the member's RSVP or a button to give one. "View event and sessions" opens the event.
- Below it are links to About us, the sponsor page and the gift page.
- While a meetup is on, and earlier that day, its card says "Today".

### On the day of a meetup

- Someone who's going to an in-person meetup, or organises it, sees the day in place of the usual home page, until the meetup ends: when doors open, their ticket, what's on now and next, the venue with its directions and Wi-Fi, and the host. Everyone else sees the usual page.
- Now and next follow what an organiser started, then the planned times, as in the app. The page checks for changes every 30 seconds while it's open.
- The page notices the check-in within a few seconds. The ticket then shrinks to "Checked in" with the time, which still opens it.
- The Wi-Fi password has a "Copy" button. The backend only sends the Wi-Fi to people who are going and to organisers.
- When the day can't be loaded, the usual page shows. A connection that drops later keeps what's on screen.
- Without JavaScript the same page shows, without "Copy", and changes after loading it again.

## Events

- `/events` lists what's coming in every chapter, then the last 20 past events. Cancelled ones stay listed until their date has passed. A member sees which ones they're going to.
- A calendar beside the list marks the days with events: green when the member is going, grey when it's past or cancelled, and square for a workshop. It opens on the month of the next event that isn't cancelled.
- It goes from the first event listed to a year from now. Pressing the month's name shows the whole year. A month without events says so and links to the next event.
- Picking a day shows only its events. Days without one can't be picked, unlike in the app.
- `/events/:id` has the poster, date, place, directions, how many are going, seats left, what it's about, its topics, the sessions with their speakers, the organisers and the sponsors. Breaks are listed but not counted as sessions. A room that every session shares is only said once. On the day, what's on says "Live now", and the page checks for changes every 30 seconds.
- Its organisers see "You're organising" instead of an RSVP button, there and on the home page's card. The event also has "Manage meetup" for them.
- Members RSVP on the event or on the home page's card, and cancel on the event. It's the same RSVP as in the app. A full event has a waitlist. A signed-out visitor signs in first and comes back to the event.
- Members save a session with the bookmark beside its title, until the event is over. It's the same as in the app, and reminds them 5 minutes before it starts and when it does. A session's own speakers see how many people saved it instead, there and in My talks. They never see who.
- The link to an online event is only shown to members who are going, and to its organisers. The venue's Wi-Fi is only on the home page, on the day.
- Everything works without JavaScript.

## Tickets

- A member who's going to an in-person event has "Show my ticket" on it, until it's over. It opens `/events/:id/ticket`, with the same QR code and short code as the app's ticket, so the app's scanner can check it in.
- The backend decides who has a ticket. A signed-out visitor signs in first, and anyone else goes back to the event.
- On the day, the open ticket asks every three seconds whether its holder is checked in. It then shows "Checked in" with the time, and welcomes them once by name with a link to the sessions. Someone checked in more than two minutes ago isn't welcomed.
- It asks nothing while the tab is hidden, and stays on screen when the connection drops.
- Without JavaScript, the ticket still shows. The check-in appears after loading the page again.

## Rating meetups

- Members rate a meetup and its talks at `/events/:id/rate`, from "Rate this meetup" on an event that's over. The ratings are the same as the app's, and the backend decides who can rate and until when: members who were checked in, or everyone going when nobody was, until the end of the first Friday that leaves at least three days. Organisers don't rate their own meetup, and speakers don't rate their own talk.
- Each talk, and the meetup overall, has five faces from "Not for me" to "Loved it!". "No rating" takes one back. A rated talk gets an optional comment, and there's one for the organisers, each up to 600 characters. "Was this your first Android254 meetup?" starts without an answer.
- Until it closes, the event has "Change your ratings", which opens the form as it was sent. Anyone else who opens the form goes back to the event, which says who can rate.
- `/organise/:id/feedback` shows organisers the average, how many rated and came, how many came for the first time, a bar for each answer and the comments. "See feedback" on a past meetup opens it, and it links to the same page for each talk.
- On a talk's page, organisers show or hide each comment. The speaker only sees the ones shown.
- `/speak/feedback/:sessionId` is what the speaker sees. "See feedback" in My talks opens it once the talk has started.
- Names are never shown. With fewer than five ratings, the pages only say that there aren't enough yet. Nothing is public.
- Everything works without JavaScript.

## Organising meetups

- `/organise` is for organisers. "Your meetups" in the account menu opens it. A signed-out visitor signs in first, and any other member gets "Page not found". The backend decides who is an organiser.
- It lists the meetups the member manages: drafts, upcoming, then past and cancelled. A meetup is managed by the organisers chosen for it. One without any can be managed by every organiser.
- "New meetup" saves a draft that only its organisers see. It has a title, description, date, start and end times, doors, a saved or a new venue or a link, seats, up to ten topics, a poster and other organisers. Times are always Nairobi's.
- The poster is 1200 × 675 pixels (16:9), the shape Meetup uses. A larger picture is cropped from its middle in the browser. Without JavaScript it's sent as it is, and must be a JPEG, PNG or WebP under 2 MB.
- "Copy" starts a new draft with everything filled in, also the organisers, topics and poster. Only the date is left out.
- "Publish" puts it on the site and in the app. "Announce it" sends one notification to the chapter's members, once, after showing what they'll get. Whichever comes next is the main button, under the meetup's details.
- "Cancel meetup" tells everyone who's going or on the waitlist, and can't be undone. "Remove" deletes a meetup for good, and is only offered while nobody is going.
- Editing doesn't tell people who RSVP'd. The form says so.
- Every published meetup is in one calendar, which `/organise` links to for Google Calendar, Apple Calendar and Outlook. After adding it once, new meetups and changes arrive by themselves, sometimes a few hours later.
- Wi-Fi for one meetup can be set in its form, and is used in place of the venue's. It needs both a name and a password. Picking another venue drops it, unless it was changed too.
- Everything works without JavaScript, except that a poster isn't cropped.

### Updates

- "Write an update" on "Manage meetup" opens `/organise/:id/updates`. An update has up to 500 characters, and notifies everyone going except its writer. Before sending it says how many people that is. It can't be changed or taken back.
- Only the meetup's own organisers can send one, from when it's published until it ends. Sending the same one again, such as after a dropped connection, tells nobody twice.
- People who are going, and organisers, see the updates at the top of the event, newest first. The newest is also on the home page on the day.
- Without JavaScript it all works.

### The agenda

- "Manage meetup" lists the sessions and breaks. `/organise/:id/agenda` changes them. Only the meetup's own organisers can, also during the meetup. Other organisers can read it, and are told how to add themselves. It's closed once the meetup has ended or was cancelled.
- A session has a title, description, kind, start and end times, room and up to ten speakers, who are members or anyone else by name. Two can't be on at once: the form says which one is on then. A break has a name, a length and what it follows, and everything after it moves.
- "Move up" and "Move down" swap an item with its neighbour. Whatever has started keeps its place.
- "Change times" sets the exact start and end. "Move everything after it" is on by default. The new times, and when the meetup would end, show before saving. Once an organiser has started something, only its end can change.
- On the day, "Running the day" shows what's on and what's next. "Start now" makes a session or break live, after showing what would move. It stays live until the next one starts, even past its time. "Planned for now" is one whose time has come that nobody has started. "Go back to the planned times" undoes the picks.
- On the day of a meetup in person, Manage meetup and its organisers' home page start with "Check people in", which opens `/organise/:id/check-in`. Any organiser can use it, until the meetup ends. It scans tickets with the camera, or takes the 6-character code, and says who was checked in, was already in, or isn't on the list. Phones that can vibrate give one long buzz for a check-in and two short ones for anything else.
- That page shows how many are checked in and the last five, and asks for other organisers' check-ins every 30 seconds. "Undo last" names the person first. Trying again after losing the connection never checks in or undoes twice.
- Without JavaScript, checking in by code still works. The camera needs it.
- The agenda checks for changes every 30 seconds on the day. When someone else changed it first, it says so and shows the latest.
- Without JavaScript it all works, but the new times don't show before saving, members can't be searched and added speakers can't be removed.

## Notifications

- `/notifications` has the same ones as the app, 30 at a time and newest first, under Today, Earlier this week and Earlier. "Older" shows the next 30. A signed-out visitor signs in first.
- Opening an unread one marks it as read, here and in the app, then goes to its event, talk or member. One about running a meetup opens its agenda, and the thank-you after a meetup opens its rating form. One about something only the app has says so, and can be marked as read. "Mark all as read" covers every page of the list.
- If marking one fails, it still opens and stays unread.
- A bell in the top bar has a dot while something is unread, and screen readers hear how many. It's counted when a page loads, not while it's open. If counting takes over a second, there's no dot.
- The app's filters are left out, because nearly everything sent today is about events.
- Everything works without JavaScript.

## Members

- `/members` lists the members who can be found, 20 at a time, with the most shared topics first. A signed-out visitor signs in first, and search engines are asked not to list it. For members, "Community" in the top bar and the mobile menu opens it. It has three tabs: People, Connections, with how many requests are waiting, and Jobs.
- Before a search, "People you should meet" shows up to four members who share a topic and aren't connected yet. They aren't repeated in the list below it. Someone who follows no topics is asked to pick some instead.
- A search matches names, GitHub names, roles and topics. "Show" narrows it to speakers, mentors, or people open to collaborate or to work, as soon as it's picked. Without JavaScript, "Search" does both. The search is in the address.
- Members who turned off "Show me in the developer network" aren't listed. They see a note about it, with a link to the switch.
- `/members/<id>` shows a member's photo, name, role, location, chips, links, topics and talks. The page only receives what it shows. Without a location it shows the city of their chapter.
- A member who can't be found, or where either one blocked the other, gets "Page not found". A member's own address opens `/profile`.
- "Connect" on a member's profile sends a request, with an optional note of up to 200 characters that only they see. For someone open to collaborate it asks for an idea. The request can be withdrawn, and a connection removed, after a confirmation.
- `/members/connections` has the requests waiting for an answer, how many were sent, and the member's connections, 20 at a time. An ignored request can be undone until the member leaves the page, and the sender isn't told.
- "Report" on a member's profile sends the organisers one of three reasons: spam, harassment or abuse, or something else. The member isn't told who sent it.
- "Block" asks first. Afterwards neither one can find or open the other, and any connection or request between them is gone. The list opens with a note about it. Settings lists blocked members, and can unblock them.
- Requests and connections are the same ones as in the app. Connecting by scanning a code stays in the app.
- Members who mentor can be asked once. After that the page says so, also when it was done in the app.

## Jobs

- `/jobs` lists jobs, 20 at a time, with featured ones first. Anyone can read them. Members open them from "Community", and visitors from "Jobs" in the top bar and the mobile menu.
- A search matches titles and companies. It can be narrowed by where, type and topic as soon as one is picked, and members can pick the topics they follow. Without JavaScript, "Search" does it. The search is in the address.
- `/jobs/<id>` shows where the job is, its type, level, pay and closing date when they're given, what the work is, its topics and the company. "Apply" opens the company's own site, and says which one. Only secure addresses are linked.
- A closed job says so and links to similar ones, instead of "Apply".
- Members save jobs in the list or on the job, and "Saved" shows only those. They're the same saved jobs as in the app. A signed-out visitor signs in first and comes back to the job.
- The jobs are the backend's. The live site must not show the sample ones.

## About us

- `/about` says who we are and shows the community's numbers: developers, meetups and talks.
- The top of the page shows the next meetup in any chapter: its date, place, seats left, how many are going and how many sessions it has. It says "Full" with no seats left and "Online" without a venue. With no upcoming meetup, or when it can't be loaded within three seconds, the card says "Date TBC" and "Venue and speakers coming soon". The design's "Get notified" is left out until it has somewhere to go.
- "What we do" covers monthly meetups and workshops. "See upcoming meetups" opens the events. The design's "Browse workshops" is left out until there's a page for it.
- "From our meetups" says photos are on their way. "Share your photos" opens an email to our contact address. The gallery itself waits for photos that the people in them have agreed to, and "See all photos" for a page of them.
- "Get involved" links to the talk, sponsor and gift pages, which say "Coming soon" until they're built.
- "Everyone is welcome here" links to the Code of Conduct, and says organisers read every report. Only the Code of Conduct says how soon they confirm one.
- "Talk to a human" shows the same email address as the legal pages. The design's three `android254.dev` addresses are left out, because that domain isn't registered.
- "Run by volunteers, backed by partners" lists the organisers and partners in `app/features/about/people.ts`, and only those who agreed to it. It stays hidden while there are no organisers. Six organisers or ten partners are enough to move across the page. They stop on hover, on focus and under reduced motion.
- It links to the Android app once `PLAY_STORE_URL` is set. Until then both apps say "Coming soon".
- "Join the next meetup" opens the next meetup's page, or the events when there isn't one. "RSVP: it's free" on the card opens the same page, and says "Join the waitlist" when the meetup is full. A member who's going, on the waitlist or organising sees that on the card with "View event", and "See all events" at the top instead. Without a meetup the card has no button until it's designed ([#88](https://github.com/android254/android254-web/issues/88)).

## Sponsor a meetup

- `/sponsor` says what sponsors pay for, four ways they benefit and what we never share about members.
- "Become a sponsor" opens an email to our contact address until the sponsor form is built.
- Benefits we can't offer yet say "Coming later": sponsored challenges, booth check-ins and the impact report.
- The design's link to the tiers waits for that page ([#34](https://github.com/android254/android254-web/issues/34)). Its list of current sponsors is left out until there are real ones who agreed to be listed.

## Call for Speakers

- `/speak` is open to everyone. It invites people to speak, and shows the formats, how it works and what speakers get. It isn't in Figma yet ([#109](https://github.com/android254/android254-web/issues/109)).
- "Submit a talk" on that page opens the form.
- The form has four steps, each with its own address: `/speak/pitch`, `/speak/content`, `/speak/experience` and `/speak/materials`. The address also holds the talk's ID, such as `?talk=…`. Search engines are asked not to list them.
- "Continue", "Back", "Save draft" and the list of steps all save the step's answers with the same API as the app, so a draft opens in either. Only "Continue" needs the step to be complete. "Save draft" then opens My talks. When saving fails, everything typed stays on the page.
- The server checks every answer, with the app's rules and wording, and focus moves to the first problem. A link typed without `https://` gets it added.
- "Submit talk" sends the talk, then shows `/speak/submitted`. If the backend finds something missing, the step that asks for it opens. Pressing it twice sends one talk.
- `/speak/talks` lists a member's drafts, submitted talks and decisions. Opening one shows the stage it's in, what happens next and what was sent. On phones, the list and the talk are separate screens. "Submit a talk" opens this page for anyone who already has a talk.
- A submitted talk can be edited until it's decided or the backend stops taking changes. The changes stay in the browser until "Save changes", which needs the whole talk to be complete, so reviewers never see half an edit. A panel stays a panel, and other talks can't become one.
- Any talk can be deleted after a confirmation, except an accepted one, because it's on the programme.
- The form, My talks and the submitted page have the top bar but no footer, so they fill the window. My talks has a link back to `/speak`. The form has one back to My talks, which saves what was typed first. Leaving a form with nothing in it saves nothing.
- Every draft needs a title. Without one, "Save draft" and the other steps ask for it, and the link back offers to leave without saving.
- "Continue" and "Back" open the next step at once, and the browser saves in the background. The form says when it's saving, saved or couldn't save, and sends a failed save again with the next one. Leaving the page before it's saved asks first. Without JavaScript, each step is saved before the next one opens.
- A member can add their own track when none fits. It's created as a topic on their profile, with the app's rules: 2 to 30 characters, no links, and up to 10 of their own. A name that's already listed picks that track.
- A panel has "Panel speakers" in place of "Experience", as in the app. The author picks their role, finds members by name and invites them as a panelist or moderator. It needs one moderator and 2 to 4 invited speakers before the next step.
- The pitch asks when someone would like to speak: any month, or one of the months the backend has open. Those are the next 12, without November and December. If they can't be loaded, the question is left out. A saved month that isn't open any more has to be changed before the talk is submitted. My talks shows the month.
- The live poll question isn't in the form, because the backend can't store it yet.
- Signed-out visitors who open a step go to `/sign-in`, then come back to the same step.
- A list of the steps, with a tick on each finished one, opens any of them. It sits beside the form on wide screens and in a row above it on small ones, where the buttons stay at the bottom of the screen.
- Moving to another step puts the keyboard at its title.
- The call is open all year, so the design's closing and reply dates are left out.

## Sign-in

- Members sign in with GitHub, on the same account as in the app. `/sign-in` welcomes people and has one button, "Continue with GitHub". Someone already signed in skips it.
- "Sign in" in the top bar and menu remembers the page it was clicked on. The sign-in page has no top bar or footer, only the logo, which goes home. When that page is the talk, sponsor or donation form, `/sign-in` says so in its title and text. Until a form is built, its page gets the general welcome, and so does the sponsor pitch.
- A meetup badge hangs beside the text, above it on small screens. On the general welcome it turns once through Member, Speaker, Sponsor and Supporter. For a form it only shows the role that matches, such as Speaker for a talk. It turns when clicked. The general welcome keeps swapping between "Karibu Android254" and "Karibu KotlinKenya". With animations turned off, both stay still.
- While GitHub opens, the button says "Opening GitHub…" and can't be pressed again.
- A form sent to `/auth/github` starts sign-in, and one sent to `/auth/sign-out` signs out. Both take the page to return to as `returnTo`, and refuse forms sent from another site.
- GitHub returns people to `/auth/callback`, then they go back to the page they came from. An address on another site is ignored, and they go to the home page.
- Cancelling on GitHub goes back to the page they came from. If sign-in fails, a page says so.
- The session is kept in cookies that scripts can't read, and are only sent over HTTPS on the live site. Signing out ends it on this browser only, so the app stays signed in.
- The live address and `http://localhost:5173` are the only ones staging returns to. Another port won't work.

- Signed in, the top bar shows the member's GitHub photo, and their first name on wide screens, from their profile in the app. It opens a menu with Your profile, My talks, Settings and Sign out. Without a photo it shows their initials. "Sign in" and "Get the Android app" leave the bar. The app button stays in the mobile menu.
- The theme button is only in the wide bar. On small screens the menu has the theme setting.
- Clicking the name or photo opens a small menu with "Sign out", which works without JavaScript. The mobile menu has "Sign out" too.
- If Supabase can't be reached, pages still load, and show the signed-out bar.

## Your profile

- `/profile` shows the member their photo, name, role, location, chips, links, community journey, topics, badges, latest three talks, mentorships and how others see them. It's the same profile as in the app, so a change on either side shows on the other. A signed-out visitor signs in first.
- Without a location it shows the city of their chapter. The chips are Organiser, the API's tags and Open to work.
- The journey numbers and badges come from `GET /v1/me/activity`. When they can't be loaded the page says so, and never shows a made-up zero. The numbers are 0 and the badges locked for everyone until the backend records check-ins.
- "Your mentorships" shows how many there are, with a link to the members who mentor.
- `/profile/settings` has the notifications sent to the member's phone, their chapter, the theme, signing out and deleting the account. Everything saves by itself. Only organisers have the switch for new RSVPs. The theme stays in the browser.
- "How others see you" has a switch for each setting, and each one saves as soon as it's flipped. Quick flips are saved one after the other. A switch that couldn't be saved goes back, with a message. Without JavaScript there's a Save button.
- The photo comes from GitHub until the member chooses their own. The browser crops it to a square and makes it 512 pixels wide before sending it, which also removes where it was taken. "Use my GitHub photo" goes back. Changing the photo needs JavaScript.
- "Edit profile" has the name, role, location and links, with the app's limits and messages, and a website link, which the app has no field for. Every save loads the latest profile first and sends back whatever wasn't asked for, such as the bio, because the API replaces the whole profile.
- "Edit topics" follows up to 50 topics. Up to 10 can be the member's own, and one they untick is deleted when they save. A name that's already listed picks that topic.
- Save is only active while something differs from what's saved. Leaving either form with changes asks first.
- Deleting the account is explained on its own page.
- The QR code for connecting with other members is only in the app.

## Legal pages

- `/privacy`, `/terms` and `/delete-account` cover both the app and the website.
- While the effective date or the usage data period in `app/features/legal/details.ts` is missing, the pages show a note in its place and ask search engines not to list them.
- `/code-of-conduct` covers events, the app, the website and online community spaces, and says how to report a problem.
- Account deletion explains the steps in the app first, then how to ask by email.
- The site doesn't store deletion requests.

## Data

- Only sign-in, sign-out and the member's name and photo in the top bar use Supabase. The photo itself loads from GitHub. Visitors who aren't signed in never cause a call to it.
- The live site is built with staging values.
