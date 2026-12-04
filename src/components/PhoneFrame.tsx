import { useEffect, useState, type ReactNode } from "react";
import { useDataVersion } from "../demo/notify";
import { useStatusTone } from "./statusbar";
import "./phone-frame.css";

export const OVERLAY_ROOT_ID = "phone-overlay-root";

function parseKst(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]) : Date.now();
}
export function useClock() {
  const version = useDataVersion();
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    let alive = true;
    fetch("/api/app")
      .then((r) => r.json())
      .then((j) => alive && setOffset(parseKst(j.now) - Date.now()))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [version]);
  return new Date(now + offset + 9 * 3600 * 1000);
}

function StatusBar() {
  const tone = useStatusTone();
  const kst = useClock();
  const h = kst.getUTCHours() % 12 || 12;
  const time = `${h}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
  return (
    <div className={`sb sb--${tone}`} aria-hidden>
      <span className="sb__time">{time}</span>
      <svg className="sb__mute" viewBox="0 0 12 13">
        <path d="M5.8 0.8C3.8 0.8 2.5 2.4 2.5 4.4v2.9L0.6 9.6v0.9h10.5v-0.9L9.2 7.3V4.4c0-2-1.3-3.6-3.4-3.6Z" fill="currentColor" />
        <path d="M4.3 11.3a1.5 1.5 0 0 0 3 0Z" fill="currentColor" />
        <path className="sb__mute-gap" d="M0.9 0.9 11.3 12.2" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M0.9 0.9 11.3 12.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <svg className="sb__island" viewBox="100 10 180 45">
        <rect x="107.4" y="13.8" width="165.4" height="35.2" rx="17.6" />
      </svg>
      <svg className="sb__signal" viewBox="0 0 18 11">
        <rect x="0" y="7" width="3" height="4" rx="0.7" fill="currentColor" />
        <rect x="5" y="5" width="3" height="6" rx="0.7" fill="currentColor" />
        <rect x="10" y="2.2" width="3" height="8.8" rx="0.7" fill="currentColor" />
        <rect x="15" y="0" width="3" height="11" rx="0.7" fill="currentColor" />
      </svg>
      <span className="sb__net">5G</span>
      <svg className="sb__battery" viewBox="329 23 30 16">
        <defs>
          <linearGradient id="sb-charge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.18" stopColor="#9bdaa5" />
            <stop offset="0.26" stopColor="#3dbc55" />
            <stop offset="0.74" stopColor="#3dbc55" />
            <stop offset="0.84" stopColor="#95dda1" />
          </linearGradient>
        </defs>
        <rect x="331.65" y="25.65" width="21.9" height="11.2" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.23" strokeWidth="1.3" />
        <path d="M355.2 29.6v3.6c.8-.2 1.4-.9 1.4-1.8s-.6-1.6-1.4-1.8Z" fill="currentColor" fillOpacity="0.45" />
        <rect x="333.4" y="26" width="7.8" height="10.2" rx="2.4" fill="url(#sb-charge)" />
        <path
          className="sb__bolt"
          d="M344.6 25.4 339.6 31.8h3.8l-3 5.2 6.6-7.2h-3.8Z"
          fill="currentColor"
          strokeWidth="0.9"
          strokeLinejoin="round"
          paintOrder="stroke"
        />
      </svg>
    </div>
  );
}

const INDICATOR_IDLE_MS = 2000;

function HomeIndicator() {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShown(false), INDICATOR_IDLE_MS);
    return () => clearTimeout(t);
  }, []);
  return <div className={`phone__home-indicator ${shown ? "" : "phone__home-indicator--idle"}`} aria-hidden />;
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
        <StatusBar />
        <div id={OVERLAY_ROOT_ID} className="phone__overlays" />
        <HomeIndicator />
      </div>
    </div>
  );
}
