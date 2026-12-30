import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useFresh } from "~/core/use-fresh";
import { useHasScripts } from "~/core/has-scripts";
import { initialsOf } from "~/core/viewer";
import { managePath } from "~/features/organise/organise";
import { Avatar } from "~/ui/avatar";
import { BackLink } from "~/ui/back-link";
import { Button } from "~/ui/button";
import { Icon } from "~/ui/icon";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import { Section } from "~/ui/section";
import { TextField } from "~/ui/text-field";
import { TwoColumns } from "~/ui/two-columns";
import { checkInDeskPath, latestCheckInsPath, type CheckInAnswer, type Desk } from "./check-in";
import styles from "./check-in-page.module.css";
import { CheckInResult } from "./check-in-result";
import { TicketScanner, type CameraProblem } from "./ticket-scanner";

const LONG_BUZZ = 400;
const TWO_SHORT_BUZZES = [150, 120, 150];

const cameraProblems: Record<CameraProblem, { title: string; text: string }> = {
  denied: {
    title: "Camera access is off",
    text: "Allow it in your browser’s settings for this site to scan tickets. You can still type their codes.",
  },
  failed: {
    title: "Couldn’t start the camera",
    text: "Another app may be using it. Close that app and try again, or type the codes.",
  },
};

type CheckInPageProps = {
  meetup: { id: string; title: string; goingCount: number };
  // Why nobody can be checked in, such as for an online meetup.
  closed: string | null;
  desk: Desk;
  // From a page that loads again without scripts.
  result?: CheckInAnswer;
};

export function CheckInPage({ meetup, closed, desk: loaded, result }: CheckInPageProps) {
  const fetcher = useFetcher<CheckInAnswer>();
  const desk = useDesk(meetup.id, loaded, fetcher.data);
  return (
    <TwoColumns
      side={
        <>
          <BackLink to={managePath(meetup.id)}>{meetup.title}</BackLink>
          <header>
            <h1 className={styles.title}>Check people in</h1>
            <p className={styles.count}>
              <strong>{desk.checkedIn}</strong> checked in · {meetup.goingCount} going
            </p>
          </header>
          {closed && <InlineNote title="Check-in is closed">{closed}</InlineNote>}
        </>
      }
    >
      <div className={styles.main}>
        {!closed && <Door eventId={meetup.id} fetcher={fetcher} result={result} />}
        <Section
          title="Recent check-ins"
          control={!closed && <UndoLast eventId={meetup.id} desk={desk} fetcher={fetcher} />}
        >
          {desk.recent.length > 0 ? (
            <ul className={styles.recent}>
              {desk.recent.map(({ name, photoUrl, entry, time }, index) => (
                <li key={`${time} ${name} ${index}`}>
                  <Avatar initials={initialsOf(name)} photoUrl={photoUrl} />
                  <div>
                    <p>{name}</p>
                    <p className={styles.quiet}>{entry}</p>
                  </div>
                  <span className={styles.quiet}>{time}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.quiet}>Nobody yet.</p>
          )}
        </Section>
      </div>
    </TwoColumns>
  );
}

// The latest count and names, from the last check-in here or from another organiser's.
function useDesk(eventId: string, loaded: Desk, answer: CheckInAnswer | undefined): Desk {
  const [known, setKnown] = useState(loaded);
  if (answer?.desk && answer.desk !== known) setKnown(answer.desk);
  return useFresh(latestCheckInsPath(eventId), known);
}

type Fetcher = ReturnType<typeof useFetcher<CheckInAnswer>>;
type DoorProps = { eventId: string; fetcher: Fetcher; result?: CheckInAnswer };
type Attempt = { name: "scanned" | "typed"; code: string; key: string };

function Door({ eventId, fetcher, result }: DoorProps) {
  const hasScripts = useHasScripts();
  const typing = useRef<HTMLFormElement>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [isOn, setIsOn] = useState(false);
  const [cameraProblem, setCameraProblem] = useState<CameraProblem | null>(null);
  const [putAway, setPutAway] = useState<CheckInAnswer | null>(null);
  const isBusy = fetcher.state !== "idle";
  const answer = fetcher.data ?? result;
  const isShown = !isBusy && answer !== putAway && Boolean(answer?.outcome ?? answer?.problem);
  const canRetry = isShown && answer?.problem === "failed" && attempt !== null;

  useEffect(() => {
    if (!fetcher.data) return;
    const type = fetcher.data.outcome?.type;
    if (type === "undone") return;
    if (type === "checkedIn" || type === "alreadyIn") typing.current?.reset();
    // Not on iPhones, whose browsers can't.
    navigator.vibrate?.(type === "checkedIn" ? LONG_BUZZ : TWO_SHORT_BUZZES);
  }, [fetcher.data]);

  const send = (next: Attempt) => {
    if (isBusy) return;
    setAttempt(next);
    const { name, code, key } = next;
    void fetcher.submit(
      { intent: "checkIn", [name]: code, key },
      { method: "post", action: checkInDeskPath(eventId) },
    );
  };
  // The same key when it's the same code again, in case the first one did arrive.
  const start = (name: Attempt["name"], code: string) => {
    const isAgain =
      fetcher.data?.problem === "failed" && attempt?.name === name && attempt.code === code;
    send(isAgain ? attempt : { name, code, key: crypto.randomUUID() });
  };

  const pressMain = () => {
    if (canRetry && attempt) send(attempt);
    else if (isShown) setPutAway(answer ?? null);
    else {
      setCameraProblem(null);
      setIsOn(!isOn);
    }
  };

  return (
    <>
      <div className={styles.door}>
        <div className={styles.stage}>
          {isOn && (
            <TicketScanner
              isPaused={isBusy || isShown}
              onCode={(code) => start("scanned", code)}
              onProblem={(problem) => {
                setIsOn(false);
                setCameraProblem(problem);
              }}
            />
          )}
          {!isOn && !isShown && hasScripts && (
            <div className={styles.idle}>
              {cameraProblem ? (
                <InlineNote tone="error" title={cameraProblems[cameraProblem].title}>
                  {cameraProblems[cameraProblem].text}
                </InlineNote>
              ) : (
                <>
                  <Icon name="qrCodeScanner" />
                  <p>Scan tickets with this device’s camera</p>
                </>
              )}
            </div>
          )}
          <div role="status" className={styles.answer}>
            {isBusy && isOn && <p className={styles.checking}>Checking the ticket…</p>}
            {isShown && answer && <CheckInResult answer={answer} />}
          </div>
        </div>
        {hasScripts && (
          <div className={styles.buttons}>
            {/* One button for all of them, so the keyboard stays on it. */}
            <Button
              emphasis={isOn && !isShown ? "tonal" : "filled"}
              busy={isBusy}
              onClick={pressMain}
            >
              {mainLabel({ isShown, canRetry, isOn, cameraProblem })}
            </Button>
            {canRetry && (
              <Button emphasis="text" onClick={() => setPutAway(answer ?? null)}>
                Not now
              </Button>
            )}
          </div>
        )}
      </div>
      <fetcher.Form
        ref={typing}
        method="post"
        action={checkInDeskPath(eventId)}
        className={styles.typing}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          start("typed", String(new FormData(event.currentTarget).get("typed") ?? "").trim());
        }}
      >
        <input type="hidden" name="intent" value="checkIn" />
        <TextField
          name="typed"
          label="Ticket code"
          placeholder="KK7F3Q"
          autoComplete="off"
          hint="If the QR code won’t scan, type the 6 characters under it."
          defaultValue={result?.typed}
          error={answer?.error}
        />
        <Button type="submit" emphasis={isOn ? "tonal" : "outlined"} busy={isBusy}>
          Check in
        </Button>
      </fetcher.Form>
    </>
  );
}

type MainState = {
  isShown: boolean;
  canRetry: boolean;
  isOn: boolean;
  cameraProblem: CameraProblem | null;
};

function mainLabel({ isShown, canRetry, isOn, cameraProblem }: MainState): string {
  if (canRetry) return "Try again";
  if (isShown) return isOn ? "Scan next" : "Next person";
  if (isOn) return "Stop camera";
  return cameraProblem ? "Try the camera again" : "Start camera";
}

const DIALOG = "undo-check-in";

type UndoLastProps = { eventId: string; desk: Desk; fetcher: Fetcher };

function UndoLast({ eventId, desk, fetcher }: UndoLastProps) {
  const last = desk.recent[0];
  if (!last) return null;
  return (
    <>
      <Button emphasis="text" popoverTarget={DIALOG}>
        Undo last
      </Button>
      <PopoverDialog
        id={DIALOG}
        title={`Undo ${last.name}’s check-in?`}
        text="Their ticket works again. You can check them in later."
      >
        <fetcher.Form
          method="post"
          action={checkInDeskPath(eventId)}
          // What happened shows where check-ins do.
          onSubmit={() => document.getElementById(DIALOG)?.hidePopover?.()}
        >
          <input type="hidden" name="key" value={desk.undoKey} />
          <Button emphasis="text" popoverTarget={DIALOG}>
            Keep it
          </Button>
          <Button
            type="submit"
            name="intent"
            value="undo"
            emphasis="danger"
            busy={fetcher.state !== "idle"}
          >
            Undo check-in
          </Button>
        </fetcher.Form>
      </PopoverDialog>
    </>
  );
}
