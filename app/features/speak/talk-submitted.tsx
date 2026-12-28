import { firstNameOf, type Viewer } from "~/core/viewer";
import { ButtonLink } from "~/ui/button";
import { SpeakerSpace } from "./speaker-space";
import type { Talk } from "./talk";
import { TalkCard } from "./talk-card";
import { talksPath } from "./talk-steps";
import styles from "./talk-submitted.module.css";

export function TalkSubmitted({ viewer, talk }: { viewer: Viewer | null; talk: Talk }) {
  const firstName = firstNameOf(viewer?.name ?? "");
  return (
    <SpeakerSpace viewer={viewer} back={{ to: "/speak", label: "Call for Speakers" }}>
      <header>
        <h1 className={styles.title}>Talk submitted</h1>
        <p className={styles.thanks}>
          Thanks{firstName && `, ${firstName}`}. Here’s what happens next.
        </p>
      </header>
      <TalkCard talk={talk} />
      <div>
        <ButtonLink to={talksPath}>View my talks</ButtonLink>
      </div>
    </SpeakerSpace>
  );
}
