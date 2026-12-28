import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

// False on the server and until React takes over the page.
export function useHasScripts() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}
