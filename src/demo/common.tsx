import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { OVERLAY_ROOT_ID } from "../components/PhoneFrame";
import { api } from "../api/client";
import type { Bank } from "../api/types";
import { ART, type ArtName } from "./art";
import { useLoadingVisible } from "./loading";
import { dismissPush, usePushNotice } from "./notify";
import { useNav } from "./nav";
import "./demo.css";

export function Art({
  name,
  size = 24,
  stroke = 1.6,
  className,
  style,
}: {
  name: ArtName;
  size?: number | string;
  stroke?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const def: { body: string; fill?: boolean; viewBox?: string } = ART[name];
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox={def.viewBox ?? "0 0 24 24"}
      fill={def.fill ? "currentColor" : "none"}
      stroke={def.fill ? "none" : "currentColor"}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: def.body }}
    />
  );
}

export function IconButton({ name, label, onClick, size = 26 }: { name: ArtName; label: string; onClick?: () => void; size?: number }) {
  return (
    <button type="button" className="d-iconbtn" aria-label={label} onClick={onClick}>
      <Art name={name} size={size} />
    </button>
  );
}

/** Standard sub-page header: back chevron + title on the left, icon buttons on the right. */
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
          <Art name="back" size={26} stroke={1.8} />
        </button>
      )}
      {title !== undefined && <h1 className="d-header__title">{title}</h1>}
      <div className="d-header__right">{right}</div>
    </header>
  );
}

/** Screen root: fills the phone, pads under the status bar, scrolls vertically. */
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

/** Dim + bouncing placeholder mark + dots, shown between screens and during requests. */
export function LoadingLayer() {
  const visible = useLoadingVisible();
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) setMounted(true);
    else {
      const t = setTimeout(() => setMounted(false), 150);
      return () => clearTimeout(t);
    }
  }, [visible]);
  if (!mounted) return null;
  return (
    <OverlayPortal>
      <div className={`d-loading ${visible ? "d-loading--on" : ""}`} role="progressbar" aria-label="불러오는 중">
        <div className="d-loading__mark">
          <Art name="mascotDot" size={54} />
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

/** iOS-style push banner fed by notify.ts. */
export function PushBanner() {
  const n = usePushNotice();
  if (!n) return null;
  return (
    <OverlayPortal>
      <div key={n.id} className="d-push" onClick={dismissPush} role="status">
        <div className="d-push__icon">
          <Art name="mascotDot" size={22} />
        </div>
        <div className="d-push__body">
          <div className="d-push__title">
            <span>{n.title}</span>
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

/** Round bank badge (color + short mark). Not a reproduction of any bank's logo. */
export function BankBadge({ bank, size = 32 }: { bank?: Bank; size?: number }) {
  const mark = bank?.mark ?? "?";
  return (
    <span
      className="d-bankbadge"
      style={{
        width: size,
        height: size,
        background: bank?.color ?? "#ddd",
        color: bank?.textColor ?? "#333",
        fontSize: mark.length > 2 ? size * 0.28 : mark.length > 1 ? size * 0.34 : size * 0.44,
      }}
      aria-hidden
    >
      {mark}
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`d-toggle ${checked ? "d-toggle--on" : ""}`} onClick={() => onChange(!checked)}>
      <span className="d-toggle__knob" />
    </button>
  );
}
