import { useEffect, useState } from "react";
import { useStatusBar } from "../components/statusbar";
import "./bean-splash.css";

const COVER_MS = 180;
const DONE_MS = 900;

export default function BeanSplash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useStatusBar("dark");

  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), DONE_MS - COVER_MS);
    const done = setTimeout(onDone, DONE_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [onDone]);

  return (
    <div className={`bspl ${leaving ? "bspl--out" : ""}`} aria-label="콩뱅크" role="img">
      <div className="bspl-mark">
        <span className="bspl-mark__dot" />
      </div>
      <div className="bspl-wordmark">콩뱅크</div>
    </div>
  );
}
