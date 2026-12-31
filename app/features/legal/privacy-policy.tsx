import { Link } from "react-router";
import { Article, type ArticleSection, type Fact, FactList } from "~/ui/article";
import { ContactEmail } from "./contact-email";
import { effectiveNote, legalDetails } from "./details";

const collected: Fact[] = [
  {
    term: "Name, GitHub username, photo and email address",
    detail: "To create your account and profile.",
    note: "From GitHub, when you sign in. You can change your name and photo",
  },
  {
    term: "Profile details",
    detail: "To show your profile and suggest people and events.",
    note: "From you: headline, bio, location, links, chapter, topics, and whether you’re open to work, collaborating or mentoring",
  },
  {
    term: "RSVPs, waitlist places and badges",
    detail: "To run meetups and show your activity.",
    note: "From your use of the app",
  },
  {
    term: "Ratings and comments on meetups and talks",
    detail: "To improve meetups and give speakers feedback.",
    note: "From you",
  },
  {
    term: "Talk proposals, drafts and panel invites",
    detail: "To review talks and plan events.",
    note: "From you",
  },
  {
    term: "Connections, connection requests and their notes, and mentorship requests",
    detail: "To connect members.",
    note: "From you and other members",
  },
  { term: "Saved jobs", detail: "To keep your list.", note: "From you" },
  { term: "Blocks and reports", detail: "To keep members safe.", note: "From you" },
  {
    term: "Notifications, notification settings and a push token for your phone",
    detail: "To send reminders and event changes.",
    note: "From the app",
  },
  {
    term: "Crash and performance reports, with device and app details",
    detail: "To find and fix problems.",
    note: "From the app",
  },
  {
    term: "Screens opened and actions taken",
    detail: "To learn what’s useful.",
    note: "From the Android app",
  },
];

const providers: Fact[] = [
  {
    term: "Supabase",
    detail: "Stores accounts and app data.",
    note: "European Union",
  },
  {
    term: "GitHub",
    detail: "Signs you in and serves profile photos.",
    note: "United States",
  },
  {
    term: "Google Firebase",
    detail: "Delivers push notifications.",
    note: "United States and other countries",
  },
  {
    term: "Google ML Kit",
    detail: "Reads QR codes on your phone, and sends Google technical usage data.",
    note: "United States and other countries",
  },
  {
    term: "Sentry",
    detail: "Receives crash and performance reports.",
    note: "European Union",
  },
  {
    term: "PostHog",
    detail: "Receives usage data from the Android app.",
    note: "United States",
  },
  { term: "Cloudflare", detail: "Hosts the website.", note: "Worldwide" },
];

const sections: ArticleSection[] = [
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <FactList facts={collected} />
        <p>The location on your profile is text you type. We don’t track where your phone is.</p>
        <p>
          You can look around as a guest. We then create an account with a random ID and no name or
          email address. If you later sign in with GitHub, we link that guest activity to your new
          account where we can.
        </p>
        <p>
          The camera is used only to scan QR codes. Scanning happens on your phone, and we don’t
          save or upload the images.
        </p>
      </>
    ),
  },
  {
    id: "what-you-have-to-give-us",
    title: "What you have to give us",
    body: (
      <p>
        No law requires you to give us this data. Without a GitHub sign-in you can browse as a
        guest, but you can’t RSVP, connect with members or propose a talk. Everything you add to
        your profile beyond that is optional.
      </p>
    ),
  },
  {
    id: "who-can-see-your-data",
    title: "Who can see your data",
    body: (
      <ul>
        <li>
          <strong>Other signed-in members</strong> can see your profile, but not your email address,
          RSVPs, saved jobs, blocks or reports.
        </li>
        <li>
          <strong>Member search:</strong> choose “No one” under Settings &gt; Developer network to
          leave search and suggestions. Members who already have your profile, such as your
          connections, can still open it.
        </li>
        <li>
          <strong>Everyone</strong> can see the name, photo and bio of a speaker on an event page.
        </li>
        <li>
          <strong>Organisers and speakers</strong> see ratings and comments without your name.
          Organisers read comments on a talk before its speaker does.
        </li>
        <li>
          <strong>The people who run Android254</strong> can see data when they need it to run
          events, review talks, handle reports or fix problems.
        </li>
      </ul>
    ),
  },
  {
    id: "companies-that-process-data",
    title: "Companies that process data for us",
    body: (
      <>
        <FactList facts={providers} />
        <p>
          These companies can see your IP address when the app or website connects to them. Usage
          data is linked to a random ID, not your name. Some actions also include the member ID of a
          profile you opened or contacted.
        </p>
        <p>
          If Android backup is on, your phone may include the app’s saved data in your Google
          backup.
        </p>
        <p>We may also share data when the law requires it.</p>
      </>
    ),
  },
  {
    id: "why-were-allowed",
    title: "Why we’re allowed to use it",
    body: (
      <>
        <p>
          We use your account, RSVP, talk and connection data to provide the service you asked for.
          We use crash reports, usage data, blocks and reports because we have a legitimate interest
          in keeping the app safe and working. Push notifications need your permission, which you
          can withdraw in your phone’s settings.
        </p>
        <p>
          Most of our providers are outside Kenya. We send them only what they need to provide the
          service.
        </p>
      </>
    ),
  },
  {
    id: "how-we-protect-it",
    title: "How we protect it",
    body: (
      <p>
        Data is encrypted while it travels between the app and our servers. Database rules limit
        what each member can read and change. The app encrypts your sign-in keys on your phone. If a
        breach puts you at real risk, we’ll tell the Data Commissioner within 72 hours of finding
        out, and tell you as soon as we reasonably can, as the law requires.
      </p>
    ),
  },
  {
    id: "how-long-we-keep-it",
    title: "How long we keep it",
    body: (
      <p>
        We keep account data until you delete your account. Crash reports are kept for up to 90
        days. Usage data is kept for {legalDetails.usageDataRetention ?? "[period to confirm]"}, and
        PostHog may take longer to erase it after that.
      </p>
    ),
  },
  {
    id: "deleting-your-account",
    title: "Deleting your account",
    body: (
      <p>
        You can delete your account and its data in the app, or by writing to us.{" "}
        <Link to="/delete-account">See how to delete your account</Link>, what is removed and what
        stays.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <>
        <p>Under Kenya’s Data Protection Act, 2019 you can:</p>
        <ul>
          <li>know how we use your data</li>
          <li>get a copy of it, in a format you can take elsewhere</li>
          <li>object to how we use some or all of it</li>
          <li>have wrong or misleading data corrected or deleted</li>
        </ul>
        <p>
          You can change most of your data in the app. For anything else, write to <ContactEmail />.
          We’ll send a copy of your data within 7 days, and answer requests to correct, delete or
          stop using it within 14 days.
        </p>
        <p>
          You can also complain to the{" "}
          <a href="https://www.odpc.go.ke">Office of the Data Protection Commissioner</a>.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        You must be 18 or older to have an account. If you think someone younger has one, tell us
        and we’ll delete it.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <p>
        The website only uses cookies it needs to work. One remembers whether you chose the light or
        dark theme. If you sign in, others keep you signed in until you sign out, and short-lived
        ones take you back to the page you came from. It doesn’t use tracking cookies.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        We’ll update this page when the policy changes and put the new date at the top. We’ll tell
        you in the app before an important change takes effect.
      </p>
    ),
  },
];

export function PrivacyPolicy() {
  return (
    <Article
      overline="Legal"
      title="Privacy policy"
      note={effectiveNote(legalDetails)}
      intro={
        <>
          <p>
            Android254 is a volunteer-run community for Android and Kotlin developers in East
            Africa. This policy covers the Android254 app and website. We don’t sell your data, and
            we don’t show ads.
          </p>
          <p>
            Android254 is responsible for your data. For any privacy question or request, write to{" "}
            <ContactEmail />.
          </p>
        </>
      }
      sections={sections}
    />
  );
}
