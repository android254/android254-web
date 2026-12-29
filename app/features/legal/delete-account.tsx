import { Link } from "react-router";
import { Article, type ArticleSection } from "~/ui/article";
import { ContactEmail } from "./contact-email";

const sections: ArticleSection[] = [
  {
    id: "in-the-app",
    title: "Delete it in the app",
    body: (
      <>
        <ol>
          <li>Open Android254 and go to Profile.</li>
          <li>Open Settings.</li>
          <li>Choose “Delete account”, then confirm.</li>
        </ol>
        <p>Your account is deleted straight away. You need an internet connection.</p>
      </>
    ),
  },
  {
    id: "without-the-app",
    title: "Ask us to delete it",
    body: (
      <>
        <p>
          If you can’t use the app, write to <ContactEmail /> with the subject “Delete my Android254
          account”. Include your GitHub username, and send it from the email address on your GitHub
          account so we know it’s you.
        </p>
        <p>We’ll reply within 14 days. You don’t need to give a reason.</p>
      </>
    ),
  },
  {
    id: "what-is-deleted",
    title: "What is deleted",
    body: (
      <>
        <ul>
          <li>your account, profile, topics and badges</li>
          <li>your RSVPs, and your place at any upcoming event</li>
          <li>your ratings of meetups and talks, with their comments</li>
          <li>your connections, connection requests and mentorship requests</li>
          <li>your talk proposals, drafts and panel invites</li>
          <li>your saved jobs, notifications and notification settings</li>
          <li>your blocks and reports, and reports about you</li>
        </ul>
        <p>We can’t bring any of this back.</p>
      </>
    ),
  },
  {
    id: "what-stays",
    title: "What stays",
    body: (
      <ul>
        <li>
          Talks you’ve already given stay on their event page with your speaker name, photo and bio,
          but without a link to your account. Write to us to have those removed too.
        </li>
        <li>
          Usage data and crash reports aren’t linked to your name. They’re erased after the periods
          in the <Link to="/privacy#how-long-we-keep-it">privacy policy</Link>.
        </li>
      </ul>
    ),
  },
];

export function DeleteAccount() {
  return (
    <Article
      overline="Your account"
      title="Delete your Android254 account"
      intro={
        <p>
          You can delete your Android254 account and its data at any time, in the app or by writing
          to us.
        </p>
      }
      sections={sections}
    />
  );
}
