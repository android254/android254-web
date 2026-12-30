import styles from "./qr-code.module.css";
import type { QrDrawing } from "./ticket";

export function QrCode({ qr }: { qr: QrDrawing }) {
  return (
    <svg
      className={styles.qr}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Your ticket’s QR code"
    >
      <path d={qr.path} />
    </svg>
  );
}
