import { Link } from "react-router";
import { Article, type ArticleSection } from "~/ui/article";
import { ContactEmail } from "./contact-email";
import { effectiveNote, legalDetails } from "./details";

const sections: ArticleSection[] = [
  {
    id: "your-account",
    title: "Your account",
    body: (
      <ul>
        <li>You must be 18 or older.</li>
        <li>
          You sign in with GitHub. Keep that account secure, because anyone who can use it can use
          your Android254 account.
        </li>
        <li>Use your own identity. Don't pretend to be another person or company.</li>
        <li>
          You can <Link to="/delete-account">delete your account</Link> at any time in Settings.
        </li>
      </ul>
    ),
  },
  {
    id: "how-we-treat-each-other",
    title: "How we treat each other",
    body: (
      <>
        <p>These rules apply in the app, on the website and at our events. Don't:</p>
        <ul>
          <li>harass, threaten, demean or discriminate against anyone</li>
          <li>post sexual, hateful, violent or illegal content</li>
          <li>send spam, scams or unwanted sales messages</li>
          <li>share someone's private information without their permission</li>
          <li>collect members' data in bulk, or use it for anything outside the community</li>
          <li>break into, overload or disrupt the app</li>
        </ul>
      </>
    ),
  },
  {
    id: "reporting-and-blocking",
    title: "Reporting and blocking",
    body: (
      <>
        <p>
          You can report or block a member from their profile. We review reports and may remove
          content, refuse entry to an event, or suspend or close an account. If you think we got it
          wrong, write to <ContactEmail />.
        </p>
        <p>
          If someone is in immediate danger, contact the local emergency services before you report
          it to us.
        </p>
      </>
    ),
  },
  {
    id: "what-you-post",
    title: "What you post",
    body: (
      <>
        <p>
          You own what you post, including your profile and talk proposals. You let us store it and
          show it in the app, on the website and in material about our events. This permission is
          free of charge and ends when you delete the content. Talks you've already given can stay
          on their event page, as the <Link to="/privacy">privacy policy</Link> explains.
        </p>
        <p>
          Post only what you have the right to share. You're responsible for what you post, if
          someone claims it breaks their rights or the law, that's between you and them, not us.
        </p>
      </>
    ),
  },
  {
    id: "copyright-and-other-rights",
    title: "Copyright and other rights",
    body: (
      <p>
        If you think something posted on Android254 breaks your copyright or other rights, write to{" "}
        <ContactEmail /> with what it is and why, and we'll look into removing it.
      </p>
    ),
  },
  {
    id: "events",
    title: "Events",
    body: (
      <ul>
        <li>Meetups are free unless the event page says otherwise.</li>
        <li>
          An RSVP holds a place for you. Cancel if you can't come, so someone on the waitlist can
          have it.
        </li>
        <li>Submitting a talk doesn't guarantee a slot.</li>
        <li>
          Dates, venues and speakers can change, and events can be cancelled. We'll update the event
          page.
        </li>
        <li>Venues may have their own rules, and you need to follow those too.</li>
      </ul>
    ),
  },
  {
    id: "jobs-sponsors-and-links",
    title: "Jobs, sponsors and links",
    body: (
      <p>
        Job posts come from other companies. We don't employ you, take part in hiring or guarantee
        that a post is accurate. Be careful with any job that asks you for money. We aren't
        responsible for websites that we link to.
      </p>
    ),
  },
  {
    id: "connecting-with-members",
    title: "Connecting with members",
    body: (
      <p>
        We don't check members' identities or skills. Use your own judgement when you meet, mentor
        or work with someone.
      </p>
    ),
  },
  {
    id: "the-app",
    title: "The app and website",
    body: (
      <>
        <p>
          Volunteers build and run Android254. We work to keep it available and accurate, but we
          can't promise that it will always work or be free of mistakes. We may change or stop parts
          of it.
        </p>
        <p>
          As far as the law allows, we aren't responsible for losses caused by using the app,
          relying on what members or companies post, or attending an event. Nothing in these terms
          removes rights or responsibilities that the law doesn't allow us to limit.
        </p>
      </>
    ),
  },
  {
    id: "ending-your-access",
    title: "Ending your access",
    body: (
      <p>
        We can suspend or close your account if you break these terms, as described under Reporting
        and blocking above.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        We may update these terms. We'll tell you in the app before an important change takes
        effect. If you don't agree with the new terms, you can delete your account.
      </p>
    ),
  },
  {
    id: "law",
    title: "Law",
    body: (
      <p>
        The laws of Kenya apply to these terms, and Kenyan courts handle disputes. Please write to
        us first so we can try to resolve the problem. If any part of these terms turns out to be
        unenforceable, the rest still applies.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Android254, <ContactEmail />
      </p>
    ),
  },
];

export function TermsOfService() {
  return (
    <Article
      overline="Legal"
      title="Terms of service"
      note={effectiveNote(legalDetails)}
      intro={
        <p>
          These terms are an agreement between you and Android254. By creating an account or
          continuing as a guest, you agree to them. The <Link to="/privacy">privacy policy</Link>{" "}
          explains how we use your data.
        </p>
      }
      sections={sections}
    />
  );
}
