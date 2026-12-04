import { useCallback, useState } from "react";
import { Route, Routes } from "react-router-dom";
import PhoneFrame from "./components/PhoneFrame";
import DevPanel from "./dev-panel/DevPanel";
import { LoadingLayer, PushBanner } from "./demo/common";
import { NavLoadingRelease } from "./demo/nav";
import DemoSplash from "./demo/DemoSplash";
import DemoHome from "./demo/DemoHome";
import DemoSend from "./demo/DemoSend";
import DemoDone from "./demo/DemoDone";
import DemoHistory from "./demo/DemoHistory";
import DemoTxDetail, { DemoTxReceipt } from "./demo/DemoTxDetail";

const APP = import.meta.env.VITE_APP ?? "demo";

// `?nosplash` skips the launch splash for the rest of the tab session.
function shouldShowSplash() {
  try {
    if (new URLSearchParams(window.location.search).has("nosplash")) sessionStorage.setItem("nosplash", "1");
    return sessionStorage.getItem("nosplash") !== "1";
  } catch {
    return true;
  }
}

function DemoApp() {
  const [splash, setSplash] = useState(shouldShowSplash);
  const endSplash = useCallback(() => setSplash(false), []);
  return (
    <>
      <PhoneFrame>
        <Routes>
          <Route path="/" element={<DemoHome />} />
          <Route path="/send" element={<DemoSend />} />
          <Route path="/send/done" element={<DemoDone />} />
          <Route path="/history/:accountId" element={<DemoHistory />} />
          <Route path="/tx/:id" element={<DemoTxDetail />} />
          <Route path="/tx/:id/receipt" element={<DemoTxReceipt />} />
          <Route path="*" element={<DemoHome />} />
        </Routes>
        <NavLoadingRelease />
        {splash && <DemoSplash onDone={endSplash} />}
        <LoadingLayer />
        <PushBanner />
      </PhoneFrame>
      <DevPanel />
    </>
  );
}

export default function App() {
  if (APP === "demo") return <DemoApp />;
  return <p style={{ padding: 24 }}>알 수 없는 앱: {APP}</p>;
}
