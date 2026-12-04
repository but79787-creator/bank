import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStatusBar } from "../components/statusbar";
import "./demo-splash.css";

const COVER_MS = 215;
const DONE_MS = 450;

const FIGURES = ["a", "b", "c", "d", "e"] as const;
const BALLOONS = ["a", "b", "c", "d"] as const;

function CardStatusBar() {
  const ref = useRef<HTMLDivElement>(null);
  // Mirrors the global status bar so the zooming window carries the same one, scaled with it.
  useLayoutEffect(() => {
    const src = ref.current?.closest(".phone")?.querySelector(":scope > .sb");
    if (src) ref.current?.replaceChildren(...Array.from(src.childNodes, (n) => n.cloneNode(true)));
  }, []);
  return <div ref={ref} className="sb sb--dark spl-sb" aria-hidden />;
}

export default function DemoSplash({ onDone }: { onDone: () => void }) {
  const [covered, setCovered] = useState(false);
  useStatusBar(covered ? "dark" : "light");

  useEffect(() => {
    const cover = setTimeout(() => setCovered(true), COVER_MS);
    const done = setTimeout(onDone, DONE_MS);
    return () => {
      clearTimeout(cover);
      clearTimeout(done);
    };
  }, [onDone]);

  return (
    <div className="spl" aria-label="실습뱅킹" role="img">
      <div className="spl-backdrop" />
      <div className="spl-card">
        <div className="spl-plane">
          <div className="spl-body">
            <h1 className="spl-slogan">
              모두의
              <br />
              평생 금융파트너
            </h1>
            <div className="spl-scene" aria-hidden>
              <div className="spl-floor" />
              {BALLOONS.map((k) => (
                <div key={k} className={`spl-balloon spl-balloon--${k}`}>
                  <i />
                </div>
              ))}
              {FIGURES.map((k) => (
                <div key={k} className={`spl-figure spl-figure--${k}`} />
              ))}
            </div>
            <div className="spl-cert" aria-hidden>
              <div className="spl-cert__mark" />
              <div className="spl-cert__text">
                <span>Mobile Accessibility</span>
                <span>모바일 접근성 인증</span>
              </div>
            </div>
            <div className="spl-wordmark">
              <span className="spl-wordmark__mark" />
              실습은행
            </div>
          </div>
          <CardStatusBar />
          <div className="spl-indicator" />
          <div className="spl-icon" aria-hidden>
            <span className="spl-icon__mark" />
            <span>실습은행</span>
          </div>
        </div>
      </div>
    </div>
  );
}
