import { useEffect, useState, type ReactNode } from "react";
import { useStatusTone } from "./statusbar";
import "./phone-frame.css";

export const OVERLAY_ROOT_ID = "phone-overlay-root";

function parseKst(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]) : Date.now();
}

/** Ticks with the server's demo clock (which may be pinned to the recording's time). */
export function useClock() {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let alive = true;
    fetch("/api/app")
      .then((r) => r.json())
      .then((j) => alive && setOffset(parseKst(j.now) - Date.now()))
      .catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return new Date(now + offset + 9 * 3600 * 1000);
}

function StatusBar() {
  const tone = useStatusTone();
  const kst = useClock();
  const h = kst.getUTCHours() % 12 || 12;
  const time = `${h}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
  return (
    <div className={`sb sb--${tone}`} aria-hidden>
      <div className="sb__left">
        <span className="sb__time">{time}</span>
        <svg className="sb__mute" viewBox="0 0 14 14">
          <path d="M7 1.6c-2 0-3.4 1.5-3.4 3.5v2.6L2.4 9.4h9.2L10.4 7.7V5.1C10.4 3.1 9 1.6 7 1.6Z" fill="currentColor" />
          <path d="M5.6 10.6a1.4 1.4 0 0 0 2.8 0" fill="currentColor" />
          <path d="M2 1.4 12.4 12.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <div className="sb__island" />
      <div className="sb__right">
        <svg className="sb__signal" viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="0.8" fill="currentColor" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="0.8" fill="currentColor" />
          <rect x="10" y="3" width="3" height="9" rx="0.8" fill="currentColor" />
          <rect x="15" y="0" width="3" height="12" rx="0.8" fill="currentColor" />
        </svg>
        <span className="sb__net">5G</span>
        <svg className="sb__battery" viewBox="0 0 27 13">
          <rect x="0.6" y="0.6" width="22.8" height="11.8" rx="3.6" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <rect x="2.2" y="2.2" width="11" height="8.6" rx="2" fill="#34C759" />
          <path d="M25 4.4v4.2c.8-.3 1.4-1.1 1.4-2.1s-.6-1.8-1.4-2.1Z" fill="currentColor" fillOpacity="0.4" />
          <path d="M12.4 1.8 8.6 7h2.6l-1 4.2 4-5.4h-2.6l.8-4Z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}

// `?capture` renders the phone at exactly 384x832 with no bezel, for
// screenshot-vs-recording comparisons. It sticks for the browser tab.
function isCapture() {
  try {
    if (new URLSearchParams(window.location.search).has("capture")) sessionStorage.setItem("capture", "1");
    return sessionStorage.getItem("capture") === "1";
  } catch {
    return false;
  }
}

export default function PhoneFrame({ children }: { children: ReactNode }) {
  const [capture] = useState(isCapture);
  return (
    <div className={capture ? "phone-stage phone-stage--capture" : "phone-stage"}>
      <div className="phone">
        <div className="phone__screen">{children}</div>
        <div id={OVERLAY_ROOT_ID} className="phone__overlays" />
        <StatusBar />
        <div className="phone__home-indicator" aria-hidden />
      </div>
    </div>
  );
}
