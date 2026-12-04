import { useSyncExternalStore } from "react";

export type PushNotice = { id: number; title: string; lines: string[]; time: string };

let current: PushNotice | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Shows the iOS-style push banner at the top of the phone for `ms`. */
export function pushNotify(n: Omit<PushNotice, "id" | "time"> & { time?: string }, ms = 4500) {
  current = { id: ++seq, time: n.time ?? "지금", title: n.title, lines: n.lines };
  emit();
  clearTimeout(timer);
  timer = setTimeout(dismissPush, ms);
}

export function dismissPush() {
  current = null;
  emit();
}

export function usePushNotice() {
  return useSyncExternalStore(subscribe, () => current);
}

// Bumped whenever balances/transactions change (transfer, dev panel), so
// mounted screens can refetch by listing the version in their effect deps.
let dataVersion = 0;
export function emitDataChanged() {
  dataVersion += 1;
  emit();
}
export function useDataVersion() {
  return useSyncExternalStore(subscribe, () => dataVersion);
}
