import { useEffect } from "react";
import "./demo-splash.css";

export default function DemoSplash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1200);
    return () => clearTimeout(t);
  }, [onDone]);
  return <div className="d-splash" />;
}
