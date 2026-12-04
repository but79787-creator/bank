import { useEffect, useSyncExternalStore } from "react";

let count = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showLoading() {
  count += 1;
  emit();
}

export function hideLoading() {
  count = Math.max(0, count - 1);
  emit();
}

export function useLoadingVisible() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => count > 0
  );
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Runs `task` behind the loading layer, keeping it up for at least `minMs`. */
export async function withLoading<T>(task: () => Promise<T>, minMs = 600): Promise<T> {
  showLoading();
  try {
    const [result] = await Promise.all([task(), sleep(minMs)]);
    return result;
  } finally {
    hideLoading();
  }
}

/** Shows the loading layer while `active` is true (e.g. while a screen's data loads). */
export function useLoadingWhile(active: boolean) {
  useEffect(() => {
    if (!active) return;
    showLoading();
    return () => hideLoading();
  }, [active]);
}
