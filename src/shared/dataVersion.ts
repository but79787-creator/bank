import { useSyncExternalStore } from "react";

// Shared across every app so the dev panel (mounted once, generic) can tell
// whichever app is running to refetch after it edits balances/transactions.
let dataVersion = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function emitDataChanged() {
  dataVersion += 1;
  listeners.forEach((l) => l());
}

export function useDataVersion() {
  return useSyncExternalStore(subscribe, () => dataVersion);
}
