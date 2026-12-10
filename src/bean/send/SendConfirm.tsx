import { useRef, useState, type PointerEvent } from "react";
import { api, ApiError } from "../../api/client";
import type { TransferResult } from "../../api/types";
import Sheet from "../../components/Sheet";
import { Art, Screen } from "../common";
import { accountTail, formatAccountNumber, formatAmount, formatWon } from "../bank";
import { showLoading, sleep, withLoading } from "../loading";
import { hideLoadingAfterNavigation } from "../nav";
import { emitDataChanged } from "../notify";
import type { ConfirmStepProps } from "./types";
import "./send-confirm.css";

const PIN_LENGTH = 4;
const PIN_DOTS = 6; // the reference screen's label and dot row say "6자리" even though the seeded account pin is 4 digits; see report.
const DISPLAY_MAX = 20;
const KEY_FLASH_MS = 180;

// Cells of the 3x4 grid in reading order; "blank" is the one corner the reference layout leaves empty.
type Cell = string | "back" | "blank";
function shuffleLayout(): Cell[] {
  const d = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return [...d.slice(0, 9), d[9], "blank", "back"];
}

function flashKeys(e: PointerEvent<HTMLDivElement>) {
  const key = (e.target as HTMLElement).closest<HTMLElement>(".bsc-kp__key");
  if (!key) return;
  const others = [...e.currentTarget.querySelectorAll<HTMLElement>(".bsc-kp__key:not(.bsc-kp__key--fn)")].filter((k) => k !== key);
  for (const k of [key, others[Math.floor(Math.random() * others.length)]]) {
    k.classList.add("bsc-kp__lit");
    setTimeout(() => k.classList.remove("bsc-kp__lit"), KEY_FLASH_MS);
  }
}

type Notice = { title: string; body?: string };

export default function SendConfirm({ app, account, draft, onChange, onEditAmount, onCancel, onDone }: ConfirmStepProps) {
  const [fraudOpen, setFraudOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinKey, setPinKey] = useState(0);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const submitting = useRef(false);

  const accountNumber = formatAccountNumber(draft.bankCode, draft.accountNumber);

  // There's no real fraud-detection backend to key off of, and the reference recording always
  // shows this interstitial for the one recipient it demonstrates — so this screen always shows
  // it too, for every recipient, rather than trying to simulate a detector.
  const next = () => {
    setFraudOpen(true);
  };

  const keepGoing = () => {
    setFraudOpen(false);
    setDialogOpen(true);
  };

  const cancelTransfer = () => {
    setFraudOpen(false);
  };

  const openPin = () => {
    setDialogOpen(false);
    setPin("");
    setPinError(null);
    setPinKey((k) => k + 1);
    setPinOpen(true);
  };

  const fail = (e: unknown) => {
    submitting.current = false;
    if (e instanceof ApiError && (e.status === 401 || e.status === 423)) emitDataChanged();
    if (e instanceof ApiError && e.status === 401) {
      const count = Number(e.data.failCount) || 1;
      const max = Number(e.data.maxFails) || 5;
      setPin("");
      setPinKey((k) => k + 1);
      setPinError(`비밀번호가 일치하지 않습니다. (${count}/${max})`);
      return;
    }
    setPinOpen(false);
    if (e instanceof ApiError && e.status === 423) {
      setNotice({
        title: "계좌비밀번호 오류 횟수를 초과했어요",
        body: `비밀번호를 ${Number(e.data.failCount) || 5}회 잘못 입력하여 이체가 제한되었습니다. 비밀번호 재설정 후 다시 이용해 주세요.`,
      });
      return;
    }
    setNotice({ title: e instanceof Error ? e.message : "요청을 처리하지 못했습니다." });
  };

  const submit = async (code: string) => {
    submitting.current = true;
    let result: TransferResult;
    try {
      result = await withLoading(
        () =>
          api.transfer({
            fromAccountId: account.id,
            bankCode: draft.bankCode,
            accountNumber: draft.accountNumber,
            amount: draft.amount,
            recipientDisplay: draft.recipientDisplay,
            myDisplay: draft.myDisplay,
            memo: draft.memo || undefined,
            pin: code,
          }),
        200
      );
    } catch (e) {
      fail(e);
      return;
    }
    setPinOpen(false);
    await sleep(450);
    showLoading();
    await sleep(400);
    hideLoadingAfterNavigation();
    onDone(result);
  };

  const typeDigit = (d: string) => {
    if (submitting.current || pin.length >= PIN_LENGTH) return;
    const nextPin = pin + d;
    setPin(nextPin);
    setPinError(null);
    if (nextPin.length === PIN_LENGTH) void submit(nextPin);
  };

  return (
    <Screen className="bsc">
      <header className="bsc-header b-header">
        <button type="button" className="b-header__back" aria-label="뒤로" onClick={onEditAmount}>
          <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10 1.5 1.8 10l8.2 8.5" />
          </svg>
        </button>
        <h1 className="b-header__title">
          {draft.holderName} <span className="bsc-caret">▾</span>
        </h1>
        <div className="b-header__right">
          <button type="button" className="bsc-cancel" onClick={onCancel}>
            취소
          </button>
        </div>
      </header>
      <p className="bsc-subtitle">
        {draft.bankShort} {accountNumber}
      </p>

      <button type="button" className="bsc-amount" onClick={onEditAmount}>
        {formatAmount(draft.amount)}원
      </button>

      {/* Single-account app, so this chevron is decorative — nothing to switch to, matching SendAmount's from-account row. */}
      <div className="bsc-source">
        <span>
          {account.ownerName}의 통장({accountTail(account.number)}): {formatWon(account.balance)}
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M1 1.2 6 6.2l5-5" />
        </svg>
      </div>

      <div className="bsc-fields">
        <label className="bsc-field">
          <span className="bsc-field__label">
            받는 분에게 표기
            <InfoIcon />
          </span>
          <input
            className="bsc-field__input"
            value={draft.recipientDisplay}
            placeholder={app.user.name}
            maxLength={DISPLAY_MAX}
            onChange={(e) => onChange({ recipientDisplay: e.target.value })}
          />
        </label>
        <label className="bsc-field">
          <span className="bsc-field__label">나에게 표기</span>
          <input
            className="bsc-field__input"
            value={draft.myDisplay === draft.holderName ? "" : draft.myDisplay}
            placeholder="미입력시 수취인명"
            maxLength={DISPLAY_MAX}
            onChange={(e) => onChange({ myDisplay: e.target.value || draft.holderName })}
          />
        </label>
      </div>

      <div className="bsc-links">
        <button type="button" className="bsc-addlink">
          +추가이체
        </button>
        <button type="button" className="bsc-more">
          더보기
        </button>
      </div>

      <button type="button" className="b-btn-primary bsc-next" onClick={next}>
        다음
      </button>

      <Sheet open={fraudOpen} onClose={cancelTransfer} className="bsc-fraud">
        <div className="bsc-fraud__body">
          <Art name="alertFill" size={40} className="bsc-fraud__icon" />
          <p className="bsc-fraud__title">
            사기 신고 계좌입니다.
            <br />
            이체에 주의하세요!
          </p>
          <p className="bsc-fraud__caption">정보 제공 : 세이프체크</p>
        </div>
        <div className="bsc-fraud__actions">
          <button type="button" className="bsc-btn bsc-btn--grey" onClick={keepGoing}>
            계속하기
          </button>
          <button type="button" className="bsc-btn bsc-btn--yellow" onClick={cancelTransfer}>
            이체취소
          </button>
        </div>
      </Sheet>

      <Sheet open={dialogOpen} onClose={() => setDialogOpen(false)} className="bsc-dialog">
        <div className="bsc-dialog__body">
          <Art name="mascotDot" size={56} className="bsc-dialog__icon" />
          <p className="bsc-dialog__title">
            <b>{draft.holderName}</b>님에게 <b>{formatAmount(draft.amount)}</b>원
            <br />
            이체하시겠습니까?
          </p>
          <p className="bsc-dialog__caption">
            받는계좌: {draft.bankShort} {accountNumber}
          </p>
        </div>
        <div className="bsc-dialog__actions">
          <button type="button" className="bsc-btn bsc-btn--grey" onClick={() => setDialogOpen(false)}>
            취소
          </button>
          <button type="button" className="bsc-btn bsc-btn--yellow" onClick={openPin}>
            이체하기
          </button>
        </div>
      </Sheet>

      <Sheet open={pinOpen} onClose={() => setPinOpen(false)} className="bsc-pin">
        <div className="bsc-pin__top">
          <button type="button" className="bsc-pin__close" aria-label="닫기" onClick={() => setPinOpen(false)}>
            <Art name="close" size={22} stroke={1.6} />
          </button>
          <h2 className="bsc-pin__title">인증 비밀번호 {PIN_DOTS}자리</h2>
          <div className="bsc-pin__dots" aria-label={`${pin.length}자리 입력됨`}>
            {Array.from({ length: PIN_DOTS }, (_, i) => (
              <i key={i} className={i < pin.length ? "bsc-pin__dot--on" : undefined} />
            ))}
          </div>
          {pinError && (
            <p className="bsc-pin__error" role="alert">
              {pinError}
            </p>
          )}
        </div>
        <div className="bsc-kp" onPointerDown={flashKeys}>
          <PinKeypad key={pinKey} onDigit={typeDigit} onBackspace={() => !submitting.current && setPin((p) => p.slice(0, -1))} />
        </div>
      </Sheet>

      <Sheet open={notice !== null} onClose={() => setNotice(null)} className="bsc-notice">
        {notice && (
          <>
            <div className="bsc-notice__body">
              <p className="bsc-notice__title">{notice.title}</p>
              {notice.body && <p className="bsc-notice__text">{notice.body}</p>}
            </div>
            <button type="button" className="b-btn-primary" onClick={() => setNotice(null)}>
              확인
            </button>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function PinKeypad({ onDigit, onBackspace }: { onDigit: (d: string) => void; onBackspace: () => void }) {
  const [cells] = useState(shuffleLayout);
  return (
    <>
      {cells.map((c, i) =>
        c === "blank" ? (
          <span key={i} aria-hidden />
        ) : c === "back" ? (
          <button key="back" type="button" className="bsc-kp__key bsc-kp__key--fn" aria-label="지우기" onClick={onBackspace}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </button>
        ) : (
          <button key={`${i}-${c}`} type="button" className="bsc-kp__key" onClick={() => onDigit(c)}>
            {c}
          </button>
        )
      )}
    </>
  );
}

function InfoIcon() {
  return (
    <svg className="bsc-info" width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <circle cx="6.5" cy="6.5" r="5.7" />
      <path d="M6.5 5.7v4.1" strokeLinecap="round" />
      <circle cx="6.5" cy="3.7" r="0.15" fill="currentColor" stroke="none" />
    </svg>
  );
}
