import { useEffect, useState, type FormEvent } from "react";

// Long enough for a slow connection. After it, or when the browser's Stop is pressed, people can
// try again.
const GIVE_UP_MILLIS = 15_000;

// For forms that load a whole new page, which useNavigation doesn't see.
export function useSending() {
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!sending) return;
    const stop = () => setSending(false);
    const timer = setTimeout(stop, GIVE_UP_MILLIS);
    // The Back button can bring the page back exactly as it was left.
    window.addEventListener("pageshow", stop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", stop);
    };
  }, [sending]);

  const onSubmit = (event: FormEvent) => {
    if (sending) event.preventDefault();
    else setSending(true);
  };
  return { sending, onSubmit };
}
