import { useEffect, useState } from "react";
import { Button } from "./button";

const SHOWN_MILLIS = 3_000;

type CopyButtonProps = {
  text: string;
  // For screen readers, such as "Copy the Wi-Fi password".
  label: string;
};

// Needs scripts, so a page shows it only once they've loaded.
export function CopyButton({ text, label }: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), SHOWN_MILLIS);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };
  return (
    <>
      <Button emphasis="tonal" onClick={() => void copy()}>
        <span aria-hidden="true">
          {result === "copied" ? "Copied" : result === "failed" ? "Couldn’t copy" : "Copy"}
        </span>
        <span className="visually-hidden">{label}</span>
      </Button>
      <span className="visually-hidden" role="status">
        {result === "copied" && "Copied"}
        {result === "failed" && "Couldn’t copy it"}
      </span>
    </>
  );
}
