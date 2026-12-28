import { Link } from "react-router";
import { Article, type ArticleSection } from "~/ui/article";
import { ContactEmail } from "./contact-email";

const sections: ArticleSection[] = [
  {
    id: "where-it-applies",
    title: "Where it applies",
    body: (
      <p>
        It applies at our events, in the app, on the website and in our online community spaces. It
        covers everyone: members, guests, speakers, mentors, sponsors, volunteers and organisers.
      </p>
    ),
  },
  {
    id: "what-we-expect",
    title: "What we expect",
    body: (
      <ul>
        <li>Be kind and respectful, including when you disagree.</li>
        <li>Welcome beginners. Every question is a fair one.</li>
        <li>Give feedback on the work, not the person.</li>
        <li>Make room for others to speak.</li>
        <li>Ask before you take or share a photo of someone, and respect a no.</li>
        <li>Follow the venue’s rules and the organisers’ safety instructions.</li>
      </ul>
    ),
  },
  {
    id: "what-we-dont-accept",
    title: "What we don’t accept",
    body: (
      <>
        <ul>
          <li>harassing, threatening, demeaning or discriminating against anyone</li>
          <li>
            insults or jokes about someone’s gender, sexual orientation, disability, appearance,
            age, ethnicity, nationality, religion or level of experience
          </li>
          <li>unwanted touching, sexual attention or messages</li>
          <li>sexual, hateful or violent content, including in talks and slides</li>
          <li>following someone, or contacting them after they’ve asked you to stop</li>
          <li>sharing someone’s private information without their permission</li>
          <li>spam, scams or unwanted sales messages</li>
          <li>disrupting talks or events on purpose</li>
          <li>punishing someone for making a report, or making a report you know is false</li>
        </ul>
        <p>If someone asks you to stop, stop straight away.</p>
      </>
    ),
  },
  {
    id: "report-a-problem",
    title: "Report a problem",
    body: (
      <>
        <p>
          If someone is in immediate danger, contact the local emergency services first. Otherwise,
          tell us in the way that suits you:
        </p>
        <ul>
          <li>
            <strong>At an event:</strong> speak to any organiser.
          </li>
          <li>
            <strong>In the app or on this site:</strong> report or block a member from their
            profile.
          </li>
          <li>
            <strong>By email:</strong> write to <ContactEmail />.
          </li>
        </ul>
        <p>
          Tell us what happened, where and when, and who was involved, if you know. You can report
          something that happened to someone else.
        </p>
      </>
    ),
  },
  {
    id: "what-happens-next",
    title: "What happens next",
    body: (
      <>
        <p>
          The organisers read reports. If your report is about an organiser, that person won’t take
          part in deciding what to do.
        </p>
        <p>
          We try to confirm we have received your report within 48 hours, even when looking into it
          takes longer.
        </p>
        <p>
          We won’t tell the person you report who reported them, unless you agree or the law
          requires it. Sometimes they may be able to guess from what happened.
        </p>
      </>
    ),
  },
  {
    id: "what-we-may-do",
    title: "What we may do",
    body: (
      <>
        <p>Depending on how serious it is, we may:</p>
        <ul>
          <li>give a warning</li>
          <li>remove content, or stop or cancel a talk</li>
          <li>ask someone to leave an event, or refuse entry to future ones</li>
          <li>suspend or close an account</li>
        </ul>
        <p>
          If you think we got it wrong, write to <ContactEmail />.
        </p>
      </>
    ),
  },
];

export function CodeOfConduct() {
  return (
    <Article
      overline="Community"
      title="Code of conduct"
      intro={
        <p>
          Android254 is for everyone who builds, or wants to build, with Android and Kotlin. This
          page explains how we treat each other and what to do if something goes wrong. It works
          alongside the <Link to="/terms">terms of service</Link>.
        </p>
      }
      sections={sections}
    />
  );
}
