import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { OVERLAY_ROOT_ID } from "../components/PhoneFrame";
import { api } from "../api/client";
import type { Bank } from "../api/types";
import { ART, type ArtDef, type ArtName } from "./art";
import { useLoadingVisible } from "./loading";
import { dismissPush, pushNotify, usePushNotice, type PushNotice } from "./notify";
import { useNav } from "./nav";
import "./demo.css";

export function Art({
  name,
  size,
  stroke,
  className,
  style,
}: {
  name: ArtName;
  size?: number;
  stroke?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const def: ArtDef = ART[name];
  const w = def.w ?? 24;
  const h = def.h ?? 24;
  const width = size ?? w;
  return (
    <svg
      className={className}
      style={style}
      width={width}
      height={(width * h) / w}
      viewBox={def.viewBox ?? `0 0 ${w} ${h}`}
      fill={def.fill ? "currentColor" : "none"}
      stroke={def.fill ? "none" : "currentColor"}
      strokeWidth={stroke ?? def.stroke ?? 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: def.body }}
    />
  );
}

export function IconButton({
  name,
  label,
  onClick,
  size,
  stroke,
  className = "",
}: {
  name: ArtName;
  label: string;
  onClick?: () => void;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  return (
    <button type="button" className={`d-iconbtn ${className}`} aria-label={label} onClick={onClick}>
      <Art name={name} size={size} stroke={stroke} />
    </button>
  );
}
export function HeaderNav({ onHome, before }: { onHome?: () => void; before?: ReactNode }) {
  return (
    <>
      {before}
      <IconButton name="home" label="홈" onClick={onHome} />
      <IconButton name="menu" label="전체메뉴" />
    </>
  );
}
export function Header({
  title,
  onBack,
  right,
  className = "",
}: {
  title?: ReactNode;
  onBack?: (() => void) | false;
  right?: ReactNode;
  className?: string;
}) {
  const { back } = useNav();
  return (
    <header className={`d-header ${className}`}>
      {onBack !== false && (
        <button type="button" className="d-header__back" aria-label="뒤로" onClick={onBack ?? (() => back())}>
          <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10 1.5 1.8 10l8.2 8.5" />
          </svg>
        </button>
      )}
      {title !== undefined && <h1 className="d-header__title">{title}</h1>}
      <div className="d-header__right">{right}</div>
    </header>
  );
}
export function Screen({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`d-screen ${className}`} style={style}>
      {children}
    </div>
  );
}

function OverlayPortal({ children }: { children: ReactNode }) {
  const root = document.getElementById(OVERLAY_ROOT_ID);
  return root ? createPortal(children, root) : null;
}
export function LoadingLayer() {
  const visible = useLoadingVisible();
  if (!visible) return null;
  return (
    <OverlayPortal>
      <div className="d-loading" role="progressbar" aria-label="불러오는 중">
        <div className="d-loading__mark">
          <span className="d-loading__figure" />
        </div>
        <div className="d-loading__dots">
          <i />
          <i />
          <i />
        </div>
      </div>
    </OverlayPortal>
  );
}

const PUSH_EXIT_MS = 215;
export function PushBanner() {
  const current = usePushNotice();
  const [shown, setShown] = useState<PushNotice | null>(current);
  const leaving = !current && !!shown;
  useEffect(() => {
    if (current) {
      setShown(current);
      return;
    }
    const t = setTimeout(() => setShown(null), PUSH_EXIT_MS);
    return () => clearTimeout(t);
  }, [current]);
  const n = current ?? shown;
  if (!n) return null;
  return (
    <OverlayPortal>
      <div key={n.id} className={`d-push ${leaving ? "d-push--out" : ""}`} onClick={dismissPush} role="status">
        <div className="d-push__icon">
          <span className="d-push__glyph" />
        </div>
        <div className="d-push__body">
          <div className="d-push__head">
            <span className="d-push__title">{n.title}</span>
            <span className="d-push__time">{n.time}</span>
          </div>
          {n.lines.map((l, i) => (
            <div key={i} className="d-push__line">
              {l}
            </div>
          ))}
        </div>
      </div>
    </OverlayPortal>
  );
}

if (import.meta.env.DEV) Object.assign(window, { __push: pushNotify });

export const UNSUPPORTED = "연습용 앱에서는 지원하지 않아요";

const TOAST_MS = 1800;
export function useToast() {
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);
  const show = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  const node = toast && (
    <div key={toast.id} className="d-toast" role="status">
      {toast.text}
    </div>
  );
  return { show, node };
}

let banksCache: Promise<Bank[]> | null = null;
export function useBanks(): Bank[] {
  const [banks, setBanks] = useState<Bank[]>([]);
  useEffect(() => {
    let alive = true;
    banksCache ??= api.banks();
    banksCache.then((b) => alive && setBanks(b)).catch(() => (banksCache = null));
    return () => {
      alive = false;
    };
  }, []);
  return banks;
}
export function BankBadge({ bank, size = 32, glyphScale = 0.44 }: { bank?: Bank; size?: number; glyphScale?: number }) {
  const mark = bank?.mark ?? "?";
  return (
    <span
      className="d-bankbadge"
      style={{
        width: size,
        height: size,
        background: bank?.color ?? "#ddd",
        color: bank?.textColor ?? "#333",
        fontSize: mark.length > 2 ? size * 0.28 : mark.length > 1 ? size * 0.34 : size * glyphScale,
      }}
      aria-hidden
    >
      {mark}
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  className = "",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`d-toggle ${checked ? "d-toggle--on" : ""} ${className}`}
      onClick={() => onChange(!checked)}
    >
      <span className="d-toggle__track" />
      <span className="d-toggle__knob" />
    </button>
  );
}
