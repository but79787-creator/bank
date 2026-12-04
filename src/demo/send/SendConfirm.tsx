import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { api, ApiError } from "../../api/client";
import type { Account, TransferResult } from "../../api/types";
import Sheet from "../../components/Sheet";
import ShuffledKeypad from "../../components/ShuffledKeypad";
import { Art, BankBadge, Header, Screen, useBanks } from "../common";
import { digitsOnly, formatAccountNumber, formatAmount } from "../bank";
import { showLoading, sleep, withLoading } from "../loading";
import { hideLoadingAfterNavigation } from "../nav";
import { emitDataChanged, useDataVersion } from "../notify";
import type { ConfirmStepProps, SendDraft } from "./types";
import "./send-confirm.css";

const PIN_LENGTH = 4;
const DISPLAY_MAX = 20;
const DUPLICATE_WINDOW_MS = 2 * 60 * 60 * 1000;
const KEY_FLASH_MS = 180;

const kstMs = (s: string) => new Date(s.replace(" ", "T")).getTime();

async function hasRecentDuplicate(account: Account, draft: SendDraft) {
  const [{ now }, list] = await Promise.all([api.app(), api.transactions(account.id, { months: 1, type: "out" })]);
  const nowMs = kstMs(now);
  const target = digitsOnly(draft.accountNumber);
  return list.items.some(
    (t) =>
      t.status === "normal" &&
      t.amount === draft.amount &&
      t.bankCode === draft.bankCode &&
      digitsOnly(t.accountNumber ?? "") === target &&
      nowMs - kstMs(t.occurredAt) <= DUPLICATE_WINDOW_MS
  );
}

// Secure keypads also light a random decoy key on each press so onlookers can't tell which digit was hit.
function flashKeys(e: PointerEvent<HTMLDivElement>) {
  const key = (e.target as HTMLElement).closest<HTMLElement>(".skp__key");
  if (!key) return;
  const others = [...e.currentTarget.querySelectorAll<HTMLElement>(".skp__key:not(.skp__key--fn)")].filter((k) => k !== key);
  for (const k of [key, others[Math.floor(Math.random() * others.length)]]) {
    k.classList.add("scf-kp__lit");
    setTimeout(() => k.classList.remove("scf-kp__lit"), KEY_FLASH_MS);
  }
}

type Notice = { title: string; body?: string };

export default function SendConfirm({ app, account, draft, onChange, onChangeRecipient, onEditAmount, onCancel, onDone }: ConfirmStepProps) {
  const banks = useBanks();
  const dataVersion = useDataVersion();
  const [from, setFrom] = useState(account);
  const [memoOpen, setMemoOpen] = useState(draft.memo !== "");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinKey, setPinKey] = useState(0);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [accountsOpen, setAccountsOpen] = useState(false);
  const submitting = useRef(false);
  const recipientInput = useRef<HTMLInputElement>(null);
  const myInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    api.account(account.id).then((a) => alive && setFrom(a), () => {});
    return () => {
      alive = false;
    };
  }, [account.id, dataVersion]);

  const toBank = banks.find((b) => b.code === draft.bankCode);
  const fromNumber = formatAccountNumber(from.bankCode, from.number);
  const recipientDisplay = draft.recipientDisplay || app.user.name;
  const myDisplay = draft.myDisplay || draft.holderName;

  const next = async () => {
    if (busy) return;
    setBusy(true);
    await sleep(200);
    await withLoading(async () => {
      const [found] = await Promise.all([hasRecentDuplicate(from, draft).catch(() => false), sleep(1150)]);
      setDuplicate(found);
      setDetailsOpen(false);
      setConfirmOpen(true);
    }, 0);
  };

  const closeConfirm = () => {
    setConfirmOpen(false);
    setBusy(false);
  };

  const openPin = () => {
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
            fromAccountId: from.id,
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
    closeConfirm();
    setSent(true);
    await sleep(1300);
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

  const focusField = (el: HTMLInputElement | null) => {
    el?.focus();
    el?.select();
  };

  return (
    <Screen className="scf">
      <Header
        className="scf-header"
        title="이체"
        onBack={false}
        right={
          <button type="button" className="scf-header__cancel" onClick={onCancel}>
            취소
          </button>
        }
      />

      <div className="scf-body">
        <button type="button" className="scf-from" onClick={() => setAccountsOpen(true)}>
          <span className="scf-from__label">출금계좌</span>
          <span className="scf-from__sep" />
          <span className="scf-from__acct">
            {from.bankShort} {fromNumber}
          </span>
          <Art name="chevronDown" size={28} stroke={1.5} className="scf-from__chev" />
        </button>

        <div className="scf-to">
          <div className="scf-to__name">
            <b>{draft.holderName}</b>님
          </div>
          <div className="scf-to__acct">
            {draft.bankName} {digitsOnly(draft.accountNumber)}
            <button type="button" className="scf-to__change" onClick={onChangeRecipient}>
              변경
            </button>
          </div>
          <button
            type="button"
            className="scf-to__multi"
            onClick={() => setNotice({ title: "여러 건 이체", body: "실습뱅킹에서는 한 번에 한 건씩 이체할 수 있어요." })}
          >
            여러 건 이체
          </button>
        </div>

        <button type="button" className="scf-amount" onClick={onEditAmount}>
          {formatAmount(draft.amount)}원
        </button>
        <div className="scf-avail">
          출금가능금액 <b>{formatAmount(from.available)}</b> 원
        </div>

        <label className="scf-field scf-field--first">
          <span className="scf-field__label">받는 분 통장 표시</span>
          <span className="scf-field__row">
            <input
              ref={recipientInput}
              className="scf-field__input"
              value={draft.recipientDisplay}
              placeholder={app.user.name}
              maxLength={DISPLAY_MAX}
              onChange={(e) => onChange({ recipientDisplay: e.target.value })}
            />
            <button type="button" className="scf-field__chev" aria-label="받는 분 통장 표시 수정" onClick={() => focusField(recipientInput.current)}>
              <Art name="chevronDown" size={24} stroke={1.5} />
            </button>
          </span>
        </label>

        <label className="scf-field">
          <span className="scf-field__label">내 통장 표시</span>
          <span className="scf-field__row">
            <input
              ref={myInput}
              className="scf-field__input"
              value={draft.myDisplay}
              placeholder={draft.holderName}
              maxLength={DISPLAY_MAX}
              onChange={(e) => onChange({ myDisplay: e.target.value })}
            />
            <button type="button" className="scf-field__chev" aria-label="내 통장 표시 수정" onClick={() => focusField(myInput.current)}>
              <Art name="chevronDown" size={24} stroke={1.5} />
            </button>
          </span>
        </label>

        {memoOpen ? (
          <label className="scf-field scf-field--memo">
            <span className="scf-field__label">메모</span>
            <span className="scf-field__row">
              <input
                className="scf-field__input scf-field__input--memo"
                value={draft.memo}
                placeholder="최대 20자"
                maxLength={DISPLAY_MAX}
                autoFocus
                onChange={(e) => onChange({ memo: e.target.value })}
              />
            </span>
          </label>
        ) : (
          <button type="button" className="scf-more" onClick={() => setMemoOpen(true)}>
            <Art name="plusCircle" size={20} stroke={1.7} />
            추가정보 입력
          </button>
        )}

        <button
          type="button"
          className="scf-fraud"
          onClick={() =>
            setNotice({
              title: "사기의심계좌 조회",
              body: `${draft.bankName} ${digitsOnly(draft.accountNumber)} 계좌는 실습 환경의 조회 대상이 아니에요.`,
            })
          }
        >
          <AlarmIcon />
          <span>사기의심계좌인지 조회할 수 있어요</span>
        </button>
      </div>

      <button type="button" className="d-btn-primary scf-next" disabled={busy} onClick={next}>
        {sent ? "확인" : "다음"}
      </button>

      <Sheet open={confirmOpen} onClose={closeConfirm} dimTop={105} className="scf-sheet">
        <div className="scf-sheet__body">
          <button type="button" className="scf-sheet__close" aria-label="닫기" onClick={closeConfirm}>
            <Art name="close" size={27} stroke={1.8} />
          </button>
          <div className="scf-route">
            <BankBadge bank={app.bank} size={32} />
            <span className="scf-route__arrows" aria-hidden>
              <span className="scf-route__track">
                {Array.from({ length: 5 }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            </span>
            <BankBadge bank={toBank} size={32} />
          </div>
          <p className="scf-sheet__title">
            <b>{draft.holderName} 님께</b>
            <br />
            <b>{formatAmount(draft.amount)}</b> 원을 이체합니다.
          </p>
          <p className="scf-sheet__acct">
            <span>{draft.bankName}</span> {formatAccountNumber(draft.bankCode, draft.accountNumber)}
          </p>
          {duplicate && (
            <div className="scf-warn">
              <WarnIcon />
              최근 2시간 내에 같은 이체거래가 있어요
            </div>
          )}
          <div className="scf-sheet__line" />
          <button
            type="button"
            className={`scf-details-toggle ${detailsOpen ? "scf-details-toggle--open" : ""}`}
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((v) => !v)}
          >
            이체 상세정보
            <Art name="chevronDown" size={20} stroke={1.5} />
          </button>
          {detailsOpen && (
            <dl className="scf-details">
              <DetailRow label="출금계좌">
                {from.bankShort} {fromNumber}
              </DetailRow>
              <DetailRow label="받는 분 통장 표시">{recipientDisplay}</DetailRow>
              <DetailRow label="내 통장 표시">{myDisplay}</DetailRow>
              {draft.memo && <DetailRow label="메모">{draft.memo}</DetailRow>}
              <DetailRow label="수수료">면제</DetailRow>
            </dl>
          )}
        </div>
        <button type="button" className="d-btn-primary scf-sheet__go" onClick={openPin}>
          이체
        </button>
      </Sheet>

      <Sheet open={pinOpen} onClose={() => setPinOpen(false)} className="scf-pin">
        <div className="scf-pin__head">
          <h2 className="scf-pin__title">계좌비밀번호</h2>
          <button type="button" className="scf-pin__close" aria-label="닫기" onClick={() => setPinOpen(false)}>
            <Art name="close" size={26} stroke={1.4} />
          </button>
        </div>
        <div className="scf-pin__dots" aria-label={`${pin.length}자리 입력됨`}>
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <i key={i} className={i < pin.length ? "scf-pin__dot--on" : undefined} />
          ))}
        </div>
        <p className={`scf-pin__hint ${pinError ? "scf-pin__hint--error" : ""}`} role={pinError ? "alert" : undefined}>
          {pinError ?? "계좌비밀번호 4자리를 입력해주세요"}
        </p>
        <div onPointerDown={flashKeys}>
          <ShuffledKeypad key={pinKey} className="scf-kp" onDigit={typeDigit} onBackspace={() => !submitting.current && setPin((p) => p.slice(0, -1))} />
        </div>
      </Sheet>

      <Sheet open={accountsOpen} onClose={() => setAccountsOpen(false)} className="scf-accts">
        <div className="scf-pin__head">
          <h2 className="scf-pin__title">출금계좌 선택</h2>
          <button type="button" className="scf-pin__close" aria-label="닫기" onClick={() => setAccountsOpen(false)}>
            <Art name="close" size={26} stroke={1.4} />
          </button>
        </div>
        <button type="button" className="scf-accts__item" onClick={() => setAccountsOpen(false)}>
          <BankBadge bank={app.bank} size={32} />
          <span className="scf-accts__text">
            <span className="scf-accts__name">{from.nickname ?? from.productName}</span>
            <span className="scf-accts__num">
              {from.bankShort} {fromNumber}
            </span>
          </span>
          <span className="scf-accts__avail">{formatAmount(from.available)}원</span>
        </button>
      </Sheet>

      <Sheet open={notice !== null} onClose={() => setNotice(null)} className="scf-msg">
        {notice && (
          <>
            <div className="scf-msg__body">
              <p className="scf-msg__title">{notice.title}</p>
              {notice.body && <p className="scf-msg__text">{notice.body}</p>}
            </div>
            <button type="button" className="d-btn-primary" onClick={() => setNotice(null)}>
              확인
            </button>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="scf-details__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function AlarmIcon() {
  return (
    <svg className="scf-fraud__icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      <path d="M2.4 12.2V7.9a5.6 5.6 0 0 1 11.2 0v4.3" />
      <rect x="0.75" y="12.2" width="14.5" height="3" rx="0.6" />
      <path d="M5.9 9a2.6 2.6 0 0 1 2.6-2.6" strokeLinecap="round" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg className="scf-warn__icon" width="17" height="15" viewBox="0 0 17 15" aria-hidden>
      <path d="M8.5 1 16 14H1z" fill="#f6cf40" stroke="#8a8152" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8.5 5.2v4.2" stroke="#9c8714" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8.5" cy="11.6" r=".9" fill="#9c8714" />
    </svg>
  );
}
