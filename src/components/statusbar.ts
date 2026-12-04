import { useEffect, useSyncExternalStore } from "react";

export type StatusTone = "dark" | "light";

let tone: StatusTone = "dark";
const listeners = new Set<() => void>();

function setTone(next: StatusTone) {
  if (next === tone) return;
  tone = next;
  listeners.forEach((l) => l());
}

export function useStatusTone(): StatusTone {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => tone
  );
}

/** Call from a screen to pick the status-bar text color while it is mounted. */
export function useStatusBar(next: StatusTone) {
  useEffect(() => {
    const prev = tone;
    setTone(next);
    return () => setTone(prev);
  }, [next]);
}
