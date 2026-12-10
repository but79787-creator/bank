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
import BeanSplash from "./bean/BeanSplash";
import BeanHome from "./bean/BeanHome";
import BeanAccount from "./bean/BeanAccount";
import BeanSend from "./bean/BeanSend";
import BeanDone from "./bean/BeanDone";
import BeanTxDetail, { BeanTxReceipt } from "./bean/BeanTxDetail";
import { LoadingLayer as BeanLoadingLayer, PushBanner as BeanPushBanner } from "./bean/common";
import { NavLoadingRelease as BeanNavLoadingRelease } from "./bean/nav";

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

function BeanApp() {
  const [splash, setSplash] = useState(shouldShowSplash);
  const endSplash = useCallback(() => setSplash(false), []);
  return (
    <>
      <PhoneFrame>
        <Routes>
          <Route path="/" element={<BeanHome />} />
          <Route path="/account/:accountId" element={<BeanAccount />} />
          <Route path="/send" element={<BeanSend />} />
          <Route path="/send/done" element={<BeanDone />} />
          <Route path="/tx/:id" element={<BeanTxDetail />} />
          <Route path="/tx/:id/receipt" element={<BeanTxReceipt />} />
          <Route path="*" element={<BeanHome />} />
        </Routes>
        <BeanNavLoadingRelease />
        {splash && <BeanSplash onDone={endSplash} />}
        <BeanLoadingLayer />
        <BeanPushBanner />
      </PhoneFrame>
      <DevPanel />
    </>
  );
}

export default function App() {
  if (APP === "demo") return <DemoApp />;
  if (APP === "bean") return <BeanApp />;
  return <p style={{ padding: 24 }}>알 수 없는 앱: {APP}</p>;
}
