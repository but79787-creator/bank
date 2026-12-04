import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { hideLoading, showLoading, sleep } from "./loading";

export type GoOptions = {
  /** false = no loading layer; number = ms to show it before switching (default 600). */
  loading?: boolean | number;
  replace?: boolean;
  state?: unknown;
};

export function useNav() {
  const navigate = useNavigate();

  const go = useCallback(
    async (to: string, opts: GoOptions = {}) => {
      const ms = opts.loading === false ? 0 : typeof opts.loading === "number" ? opts.loading : 600;
      if (ms > 0) {
        showLoading();
        await sleep(ms);
      }
      navigate(to, { replace: opts.replace, state: opts.state });
      if (ms > 0) requestAnimationFrame(() => hideLoading());
    },
    [navigate]
  );

  /** History back; falls back to home when the screen was opened directly. */
  const back = useCallback(
    async (opts: { loading?: boolean | number } = {}) => {
      const ms = opts.loading === true ? 600 : typeof opts.loading === "number" ? opts.loading : 0;
      if (ms > 0) {
        showLoading();
        await sleep(ms);
      }
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (idx > 0) navigate(-1);
      else navigate("/", { replace: true });
      if (ms > 0) requestAnimationFrame(() => hideLoading());
    },
    [navigate]
  );

  return { go, back };
}
