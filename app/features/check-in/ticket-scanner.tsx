import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createCodeWatcher } from "./check-in";
import styles from "./ticket-scanner.module.css";

export type CameraProblem = "denied" | "failed";

const READ_EVERY_MILLIS = 150;
// Enough to read a ticket at arm's length, and quick on older phones.
const LONGEST_SIDE = 720;

type TicketScannerProps = {
  // Keeps the camera on without reporting codes.
  isPaused: boolean;
  onCode: (code: string) => void;
  onProblem: (problem: CameraProblem) => void;
};

export function TicketScanner({ isPaused, onCode, onProblem }: TicketScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [isReady, setIsReady] = useState(false);
  const report = useEffectEvent(onCode);
  const fail = useEffectEvent(onProblem);
  const checkPaused = useEffectEvent(() => isPaused);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    let hasLeft = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const watch = createCodeWatcher((code) => report(code));

    const start = async () => {
      try {
        const [read, opened] = await Promise.all([loadReader(), openCamera()]);
        stream = opened;
        if (hasLeft) return stop();
        player.srcObject = opened;
        await player.play();
        if (hasLeft) return;
        setIsReady(true);
        const look = () => {
          const code = read(player);
          if (code) watch(code, Date.now(), checkPaused());
          timer = setTimeout(look, READ_EVERY_MILLIS);
        };
        look();
      } catch (error) {
        stop();
        if (hasLeft) return;
        const isDenied = error instanceof DOMException && error.name === "NotAllowedError";
        fail(isDenied ? "denied" : "failed");
      }
    };
    void start();
    return () => {
      hasLeft = true;
      clearTimeout(timer);
      stop();
    };
  }, []);

  return (
    <div className={styles.scanner}>
      <video ref={video} className={styles.video} playsInline muted aria-hidden="true" />
      <p className={styles.hint}>{isReady ? "Hold a ticket’s QR code here" : "Starting camera…"}</p>
    </div>
  );
}

const openCamera = () =>
  navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
  });

// iPhone browsers can't read QR codes themselves, so this comes with a reader. It only loads with
// the camera.
async function loadReader(): Promise<(player: HTMLVideoElement) => string | null> {
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No canvas");
  return (player) => {
    const { videoWidth, videoHeight } = player;
    if (!videoWidth || player.readyState < player.HAVE_CURRENT_DATA) return null;
    const scale = Math.min(1, LONGEST_SIDE / Math.max(videoWidth, videoHeight));
    canvas.width = Math.round(videoWidth * scale);
    canvas.height = Math.round(videoHeight * scale);
    context.drawImage(player, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(data, width, height, { inversionAttempts: "dontInvert" })?.data || null;
  };
}
