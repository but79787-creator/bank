import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigationType, useParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { Account, Lookup, Transaction } from "../api/types";
import { Art, Header, IconButton, Screen, UNSUPPORTED, useToast } from "./common";
import { digitsOnly, fmtFullTime, formatAmount } from "./bank";
import { hideLoading, showLoading } from "./loading";
import { useNav } from "./nav";
import { emitDataChanged, useDataVersion } from "./notify";
import "./demo-tx.css";

const ENTER_MS = 440;
const SETTLE_MS = 90;
const EXIT_MS = 360;
const MEMO_MAX = 20;
const PRACTICE_MARK = "연습용 · 실제 거래 아님";

type TxData = { transaction: Transaction; account: Account };

const isTransferOut = (tx: Transaction) => tx.direction === "out" && !!tx.bankCode && !!tx.accountNumber;

const txCache = new Map<string, TxData>();
const memoDrafts = new Map<string, string>();

function useTx(id: string) {
  const version = useDataVersion();
  const [data, setData] = useState<TxData | null>(() => txCache.get(id) ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    api
      .transaction(id)
      .then((d) => {
        txCache.set(id, d);
        if (!alive) return;
        setData(d);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [id, version]);
  return { data, failed };
}

// Routes unmount the screen underneath on navigation, so a DOM copy taken during
// render (while it is still mounted) stands in for it behind the sliding panel.
type Snapshot = { node: HTMLElement; scrolls: [index: number, top: number, left: number][] };
const snapshots = new Map<string, Snapshot>();
const MAX_SNAPSHOTS = 6;

function captureCurrentScreen(): Snapshot | null {
  const src = document.querySelector(".phone__screen")?.firstElementChild;
  if (!(src instanceof HTMLElement)) return null;
  const scrolls: Snapshot["scrolls"] = [];
  [src, ...src.querySelectorAll("*")].forEach((el, i) => {
    if (el.scrollTop || el.scrollLeft) scrolls.push([i, el.scrollTop, el.scrollLeft]);
  });
  const node = src.cloneNode(true) as HTMLElement;
  const inputs = src.querySelectorAll("input");
  node.querySelectorAll("input").forEach((el, i) => el.setAttribute("value", inputs[i].value));
  return { node, scrolls };
}

function snapshotFor(key: string, pushed: boolean) {
  if (pushed && !snapshots.has(key)) {
    const snap = captureCurrentScreen();
    if (snap) {
      snapshots.set(key, snap);
      if (snapshots.size > MAX_SNAPSHOTS) snapshots.delete(snapshots.keys().next().value!);
    }
  }
  return snapshots.get(key) ?? null;
}

function Backdrop({ snap }: { snap: Snapshot }) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const node = snap.node.cloneNode(true) as HTMLElement;
    el.appendChild(node);
    const all = [node, ...node.querySelectorAll("*")];
    for (const [i, top, left] of snap.scrolls) {
      const target = all[i];
      if (!target) continue;
      target.scrollTop = top;
      target.scrollLeft = left;
    }
    return () => node.remove();
  }, [snap]);
  return <div ref={host} className="txs-backdrop" aria-hidden inert />;
}

type Phase = "wait" | "enter" | "idle" | "exit";

function useStackedScreen(ready: boolean) {
  const { key } = useLocation();
  const pushed = useNavigationType() === "PUSH";
  const { back } = useNav();
  const [snap] = useState(() => snapshotFor(key, pushed));
  const [phase, setPhase] = useState<Phase>(pushed ? "wait" : "idle");

  const busy = phase === "wait" || phase === "enter";
  useLayoutEffect(() => {
    if (!busy) return;
    showLoading();
    return () => hideLoading();
  }, [busy]);

  useEffect(() => {
    if (phase === "wait" && ready) setPhase("enter");
    if (phase !== "enter") return;
    const t = setTimeout(() => setPhase("idle"), ENTER_MS + SETTLE_MS);
    return () => clearTimeout(t);
  }, [phase, ready]);

  useEffect(() => {
    if (phase !== "exit") return;
    const t = setTimeout(() => {
      snapshots.delete(key);
      back();
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [phase, key, back]);

  const close = useCallback(() => setPhase((p) => (p === "idle" ? "exit" : p)), []);
  return { phase, snap, close };
}

function Stack({
  phase,
  snap,
  className,
  overlay,
  children,
}: {
  phase: Phase;
  snap: Snapshot | null;
  className: string;
  overlay?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="txs-stack">
      {snap && phase !== "idle" && <Backdrop snap={snap} />}
      <Screen className={`txs-panel txs-panel--${phase} ${className}`}>{children}</Screen>
      {phase !== "exit" && overlay}
    </div>
  );
}


function TxHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Header
      title={title}
      onBack={false}
      className="txs-header"
      right={<IconButton name="close" label="닫기" size={24} stroke={1.45} className="txs-header__close" onClick={onClose} />}
    />
  );
}

function Won({ value, className }: { value: string; className: string }) {
  return (
    <span className={className}>
      {value}
      <span className={`${className}-unit`}>원</span>
    </span>
  );
}

function Row({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`txd-row ${className}`}>
      <dt className="txd-row__label">{label}</dt>
      <dd className="txd-row__value">{children}</dd>
    </div>
  );
}

function Unavailable({ text }: { text: string }) {
  return <p className="txs-empty">{text}</p>;
}

export default function DemoTxDetail() {
  const { id = "" } = useParams();
  const { key } = useLocation();
  const { go } = useNav();
  const { data, failed } = useTx(id);
  const { phase, snap, close } = useStackedScreen(!!data || failed);
  const toast = useToast();
  const [draft, setDraft] = useState<string | null>(() => memoDrafts.get(key) ?? null);
  const saving = useRef(false);

  const savedMemo = data?.transaction.memo ?? "";
  const memo = draft ?? savedMemo;

  const editMemo = (value: string) => {
    const next = value.slice(0, MEMO_MAX);
    setDraft(next);
    memoDrafts.set(key, next);
  };

  const dismiss = () => {
    memoDrafts.delete(key);
    close();
  };

  const confirm = async () => {
    if (saving.current) return;
    const next = memo.trim();
    if (data && next !== savedMemo) {
      saving.current = true;
      try {
        await api.saveMemo(data.transaction.id, next);
        emitDataChanged();
      } catch (e) {
        saving.current = false;
        toast.show(e instanceof ApiError ? e.message : "메모를 저장하지 못했어요");
        return;
      }
    }
    dismiss();
  };

  const tx = data?.transaction;
  const account = data?.account;
  const transfer = tx ? isTransferOut(tx) : false;

  const sendAgain = () => {
    if (!tx?.bankCode || !tx.accountNumber) return;
    const recipient: Lookup = {
      bankCode: tx.bankCode,
      bankName: tx.bankName ?? tx.bankCode,
      bankShort: tx.bankShort ?? tx.bankCode,
      accountNumber: tx.accountNumber,
      holderName: tx.holderName ?? tx.title,
    };
    go("/send", { state: { recipient } });
  };

  return (
    <Stack phase={phase} snap={snap} className="txd" overlay={toast.node}>
      <TxHeader title="거래내역상세" onClose={dismiss} />
      <div className="txd-body">
        {tx && account ? (
          <>
            <section className="txd-summary">
              <h2 className="txd-name">{tx.title}</h2>
              <div className={`txd-amount ${tx.direction === "in" ? "txd-amount--in" : ""}`}>
                <Won value={`${tx.direction === "in" ? "+" : "-"}${formatAmount(tx.amount)}`} className="txd-amount__num" />
              </div>
              <div className="txd-balance">
                거래후 잔액 <Won value={formatAmount(tx.balanceAfter)} className="txd-balance__num" />
              </div>
            </section>
            <dl className="txd-rows">
              <Row label="거래일시">{fmtFullTime(tx.occurredAt)}</Row>
              {tx.direction === "out" && (
                <Row label="출금계좌">
                  <span className="txd-row__bank">{account.bankShort}</span> <span className="txs-num">{digitsOnly(account.number)}</span>
                </Row>
              )}
              <Row label="거래유형">
                <span className="txs-kr">{tx.kind}</span>
              </Row>
              {tx.status !== "normal" && (
                <Row label="거래상태" className="txd-row--cancel">
                  {tx.status === "cancel" ? "취소" : "취소된 거래"}
                </Row>
              )}
              {transfer && (
                <Row label="받는계좌">
                  <button type="button" className="txd-link" onClick={sendAgain}>
                    <span className="txd-link__text txs-kr">{tx.bankShort}</span> <span className="txd-link__text txs-num">{tx.accountNumber}</span>
                    <Art name="chevronRight" size={20} stroke={1.8} className="txd-link__chev" />
                  </button>
                </Row>
              )}
            </dl>
            {transfer && (
              <div className="txd-actions">
                <button type="button" className="txd-action" onClick={() => toast.show(UNSUPPORTED)}>
                  <Art name="share" size={21} stroke={2} className="txd-action__icon" />
                  공유하기
                </button>
                <span className="txd-actions__sep" aria-hidden />
                <button type="button" className="txd-action" onClick={() => go(`/tx/${tx.id}/receipt`)}>
                  <Art name="download" size={23} stroke={1.9} className="txd-action__icon txd-action__icon--receipt" />
                  이체확인증
                </button>
              </div>
            )}
            <label className={`txd-memo ${transfer ? "" : "txd-memo--solo"}`}>
              <span className="txd-memo__label">메모</span>
              <input
                className="txd-memo__input"
                value={memo}
                maxLength={MEMO_MAX}
                placeholder={`메모 입력(최대 ${MEMO_MAX}자)`}
                onChange={(e) => editMemo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
            </label>
          </>
        ) : (
          failed && <Unavailable text="거래내역을 찾을 수 없습니다." />
        )}
      </div>
      <button type="button" className="d-btn-primary txd-confirm" onClick={confirm}>
        확인
      </button>
    </Stack>
  );
}

const kr = (text: ReactNode) => <span className="txs-kr">{text}</span>;
const num = (text: ReactNode) => <span className="txs-num">{text}</span>;

function ReceiptRow({ label, lines }: { label: string; lines: ReactNode[] }) {
  return (
    <div className="txr-row">
      <dt className="txr-row__label">{label}</dt>
      <dd className="txr-row__value">
        {lines.map((line, i) => (
          <span key={i} className="txr-row__line">
            {line}
          </span>
        ))}
      </dd>
    </div>
  );
}

const WATERMARK_LINES = 7;

export function DemoTxReceipt() {
  const { id = "" } = useParams();
  const { data, failed } = useTx(id);
  const { phase, snap, close } = useStackedScreen(!!data || failed);
  const toast = useToast();

  const tx = data?.transaction;
  const account = data?.account;
  const ok = tx && account && isTransferOut(tx);

  return (
    <Stack phase={phase} snap={snap} className="txr" overlay={toast.node}>
      <TxHeader title="이체확인증" onClose={close} />
      <div className="txr-body">
        {ok ? (
          <>
            <div className="txr-title">
              <h2 className="txr-title__text">이체확인증 [거래참고용]</h2>
              <span className="txr-stamp">{PRACTICE_MARK}</span>
            </div>
            <div className="txr-sheet">
              <dl className="txr-rows">
                <ReceiptRow label="이체일시" lines={[fmtFullTime(tx.occurredAt)]} />
                <ReceiptRow label="예금주" lines={[kr(account.ownerName)]} />
                <ReceiptRow label="출금계좌" lines={[kr(account.bankShort), num(digitsOnly(account.number))]} />
                <ReceiptRow label="받는 분" lines={[kr(tx.holderName ?? tx.title)]} />
                <ReceiptRow label="받는 계좌" lines={[kr(tx.bankShort), num(tx.accountNumber)]} />
                <ReceiptRow label="이체금액" lines={[<Won value={formatAmount(tx.amount)} className="txr-won" />]} />
                <ReceiptRow label="수수료" lines={[<Won value={formatAmount(tx.fee)} className="txr-won" />]} />
                <ReceiptRow label="받는 분 통장 표시" lines={[kr(tx.recipientDisplay ?? account.ownerName)]} />
                <ReceiptRow label="내 통장 표시" lines={[kr(tx.myDisplay ?? tx.holderName ?? tx.title)]} />
              </dl>
              <div className="txr-watermark" aria-hidden>
                {Array.from({ length: WATERMARK_LINES }, (_, i) => (
                  <span key={i}>
                    {PRACTICE_MARK}　{PRACTICE_MARK}
                  </span>
                ))}
              </div>
            </div>
            <ul className="txr-notes">
              <li>위의 내용이 정상적으로 거래되었음을 확인합니다.</li>
              <li>
                이체확인증은 고객 편의를 위하여 제공되는 것으로 <b>거래
                <br />
                참고용으로만 사용될 수 있습니다.</b>
              </li>
              <li>
                본 확인증 내용을 임의로 위·변조하여 행사할 경우
                <br />
                형법(제231조 및 234조)에 따라 처벌받을 수 있습니다.
              </li>
            </ul>
            <div className="txr-brand">
              <Art name="mascotDot" size={22} className="txr-brand__mark" />
              실습은행
            </div>
          </>
        ) : (
          (failed || data) && <Unavailable text="이체확인증을 발급할 수 없는 거래입니다." />
        )}
      </div>
      <div className="txr-actions">
        <button type="button" className="txr-btn txr-btn--share" onClick={() => toast.show(UNSUPPORTED)}>
          공유
        </button>
        <button type="button" className="txr-btn txr-btn--save" onClick={() => toast.show(UNSUPPORTED)}>
          이미지저장
        </button>
      </div>
    </Stack>
  );
}
