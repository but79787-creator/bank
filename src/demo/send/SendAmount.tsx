import { useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import { formatAccountNumber, formatAmount } from "../bank";
import { Header, Screen } from "../common";
import DemoKeyboard, { type KeyboardKey, type QuickKey } from "../DemoKeyboard";
import { useLoadingVisible, withLoading } from "../loading";
import { useDataVersion } from "../notify";
import type { AmountStepProps } from "./types";
import "./send-amount.css";

const MAX_DIGITS = 13;
const INTRO_MS = 100;
const SLIDE_IN_MS = 300;
const INTRO_LOADING_MS = 270;
const KEYPAD_OPEN_DELAY_MS = 50;
const KEYPAD_CLOSE_MS = 120;
const CONFIRM_DELAY_MS = 430;

type Phase = "intro" | "entry" | "leaving";

export default function SendAmount({ account, draft, onCancel, onChangeRecipient, onConfirm }: AmountStepProps) {
  const loadingVisible = useLoadingVisible();
  const dataVersion = useDataVersion();
  const [phase, setPhase] = useState<Phase>(draft.amount > 0 ? "entry" : "intro");
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [digits, setDigits] = useState(draft.amount > 0 ? String(draft.amount) : "");
  const [available, setAvailable] = useState(account.available);
  const introStarted = useRef(false);
  const [mountedAt] = useState(() => Date.now());
  const seenVersion = useRef(dataVersion);
  const confirmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const amount = Number(digits || "0");
  const over = amount > available;
  const canConfirm = amount > 0 && !over;

  useEffect(() => {
    if (phase !== "intro" || loadingVisible || introStarted.current) return;
    const t = setTimeout(async () => {
      introStarted.current = true;
      const fresh = await withLoading(() => api.account(account.id).catch(() => account), INTRO_LOADING_MS);
      setAvailable(fresh.available);
      setPhase("entry");
    }, Math.max(INTRO_MS, mountedAt + SLIDE_IN_MS + INTRO_MS - Date.now()));
    return () => clearTimeout(t);
  }, [phase, loadingVisible, account, mountedAt]);

  useEffect(() => {
    if (phase !== "entry") return;
    const t = setTimeout(() => setKeypadOpen(true), KEYPAD_OPEN_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => () => clearTimeout(confirmTimer.current), []);

  useEffect(() => {
    if (dataVersion === seenVersion.current) return;
    seenVersion.current = dataVersion;
    let alive = true;
    api
      .account(account.id)
      .then((a) => alive && setAvailable(a.available))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [dataVersion, account.id]);

  const press = (key: KeyboardKey) => {
    if (key === "back") {
      setDigits((d) => d.slice(0, -1));
      return;
    }
    setDigits((d) => (d === "" && key.startsWith("0") ? d : (d + key).slice(0, MAX_DIGITS)));
  };

  const quick = (key: QuickKey) => {
    const next = String(key === "all" ? available : amount + key);
    if (next.length <= MAX_DIGITS) setDigits(next === "0" ? "" : next);
  };

  const proceed = (closeFirst: boolean) => {
    if (!canConfirm || phase !== "entry") return;
    setPhase("leaving");
    setKeypadOpen(false);
    confirmTimer.current = setTimeout(() => onConfirm(amount), (closeFirst ? KEYPAD_CLOSE_MS : 0) + CONFIRM_DELAY_MS);
  };

  const recipient = (
    <>
      <b className="sa-to__name">{draft.holderName}</b>님
    </>
  );

  if (phase === "intro") {
    return (
      <Screen className="sa sa--intro">
        <Header title="이체" onBack={false} right={<CancelButton onClick={onCancel} />} className="sa-header" />
        <div className="sa-slide">
          <div className="sa-from">
            <span className="sa-from__label">출금계좌</span>
            <i className="sa-from__sep" />
            <span className="sa-from__bank">{account.bankShort}</span>
            <span className="sa-from__number">{formatAccountNumber(account.bankCode, account.number)}</span>
            <svg className="sa-from__chevron" width="16" height="9" viewBox="0 0 16 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M1.2 1.2 8 7.8l6.8-6.6" />
            </svg>
          </div>
          <div className="sa-to sa-to--intro">
            <div className="sa-to__line">{recipient}</div>
            <div className="sa-to__line sa-to__account">
              <span className="sa-to__bank">{draft.bankShort}</span>
              {draft.accountNumber}
              <button type="button" className="sa-to__change" onClick={onChangeRecipient}>
                변경
              </button>
            </div>
          </div>
          <p className="sa-ask">얼마를 보낼까요?</p>
          <p className="sa-fraud">
            <svg className="sa-fraud__icon" width="16" height="15" viewBox="0 0 16 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
              <path d="M2.4 11.4V6.4a5.6 5.6 0 0 1 11.2 0v5" />
              <rect x="0.8" y="11.4" width="14.4" height="2.8" rx="0.4" />
              <path d="m5.2 8.2 2-2.6" strokeLinecap="round" />
            </svg>
            <span className="sa-fraud__text">사기의심계좌인지 조회할 수 있어요</span>
          </p>
          <button type="button" className="d-btn-primary sa-next">
            다음
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen className="sa">
      <div className="sa-body" onClick={() => phase === "entry" && setKeypadOpen(false)}>
        <Header title="이체" onBack={false} right={<CancelButton onClick={onCancel} />} className="sa-header" />
        <div className="sa-to">
          <div className="sa-to__line">{recipient}</div>
          <div className="sa-to__line sa-to__account">
            <span className="sa-to__bank">{draft.bankShort}</span>
            {draft.accountNumber}
          </div>
        </div>
        <button
          type="button"
          className="sa-amount"
          onClick={(e) => {
            e.stopPropagation();
            if (phase === "entry") setKeypadOpen(true);
          }}
        >
          {formatAmount(amount)}원
        </button>
        <p className="sa-available">
          <span className="sa-available__label">출금가능금액</span> <span className="sa-available__value">{formatAmount(available)}</span>{" "}
          <span className="sa-available__unit">원</span>
        </p>
        {over && (
          <p className="sa-error" role="alert">
            출금가능금액을 초과했어요
          </p>
        )}
      </div>
      <button type="button" className="d-btn-primary sa-next" disabled={over} onClick={() => (canConfirm ? proceed(false) : setKeypadOpen(true))}>
        다음
      </button>
      <DemoKeyboard open={keypadOpen} onKey={press} onQuick={quick} onConfirm={() => proceed(true)} confirmDisabled={over} />
    </Screen>
  );
}

function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="sa-cancel" onClick={onClick}>
      취소
    </button>
  );
}
