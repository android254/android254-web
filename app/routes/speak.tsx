import { pageMeta } from "~/core/meta";
import { SpeakPitch } from "~/features/speak/speak-pitch";

export function meta() {
  return pageMeta(
    "Call for Speakers",
    "Speak at an Android254 meetup. First talk or fiftieth, pitch it in four short steps.",
  );
}

export default function Speak() {
  return <SpeakPitch />;
}
