import { useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hideLoading, showLoading, sleep } from "./loading";

export type GoOptions = {
  loading?: boolean | number;
  replace?: boolean;
  state?: unknown;
};

let pendingHides = 0;
let fallback: ReturnType<typeof setTimeout> | undefined;

function flushPendingHides() {
  clearTimeout(fallback);
  for (; pendingHides > 0; pendingHides -= 1) hideLoading();
}

/**
 * Hides one loading layer once the next route has committed, so the dim never
 * drops for a frame between screens (React Router renders routes in a transition).
 * Call it right before navigating.
 */
export function hideLoadingAfterNavigation() {
  pendingHides += 1;
  clearTimeout(fallback);
  fallback = setTimeout(flushPendingHides, 1500);
}

/** Render after <Routes>: its effect runs after the new screen's effects have taken their own loading. */
export function NavLoadingRelease() {
  const { key } = useLocation();
  useEffect(flushPendingHides, [key]);
  return null;
}

export function useNav() {
  const navigate = useNavigate();

  const go = useCallback(
    async (to: string, opts: GoOptions = {}) => {
      const ms = opts.loading === false ? 0 : typeof opts.loading === "number" ? opts.loading : 600;
      if (ms > 0) {
        showLoading();
        await sleep(ms);
        hideLoadingAfterNavigation();
      }
      navigate(to, { replace: opts.replace, state: opts.state });
    },
    [navigate]
  );

  const back = useCallback(
    async (opts: { loading?: boolean | number } = {}) => {
      const ms = opts.loading === true ? 600 : typeof opts.loading === "number" ? opts.loading : 0;
      if (ms > 0) {
        showLoading();
        await sleep(ms);
        hideLoadingAfterNavigation();
      }
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (idx > 0) navigate(-1);
      else navigate("/", { replace: true });
    },
    [navigate]
  );

  return { go, back };
}
