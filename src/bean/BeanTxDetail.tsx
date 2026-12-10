import { useEffect, useRef, useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { Account, Transaction } from "../api/types";
import { Art, IconButton, Screen, useToast } from "./common";
import { fmtFullTime, formatAccountNumber, formatWon, maskAccountNumber } from "./bank";
import { useLoadingWhile } from "./loading";
import { useNav } from "./nav";
import { emitDataChanged, useDataVersion } from "./notify";
import "./bean-tx.css";

const MEMO_MAX = 20;
const PRACTICE_MARK = "연습용 · 실제 거래 아님";

type TxData = { transaction: Transaction; account: Account };

function useTx(id: string) {
  const version = useDataVersion();
  const [data, setData] = useState<TxData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    api
      .transaction(id)
      .then((d) => {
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

function Row({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`btxd-row ${className}`}>
      <span className="btxd-row__label">{label}</span>
      <span className="btxd-row__value">{children}</span>
    </div>
  );
}

// Simplified: a plain routed screen instead of demo's stacked slide-up panel + DOM
// snapshot backdrop. The reference video shows no header/close affordance on this
// sheet either (only the bottom bar dismisses it), so this mirrors that directly.
export default function BeanTxDetail() {
  const { id = "" } = useParams();
  const { back } = useNav();
  const { data, failed } = useTx(id);
  const toast = useToast();
  useLoadingWhile(!data && !failed);

  const [draft, setDraft] = useState<string | null>(null);
  const saving = useRef(false);

  const savedMemo = data?.transaction.memo ?? "";
  const memo = draft ?? savedMemo;

  const confirm = async () => {
    if (saving.current) return;
    if (!data) return back();
    const next = memo.trim();
    if (next !== savedMemo) {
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
    back();
  };

  const tx = data?.transaction;
  const account = data?.account;
  const transfer = !!tx?.bankCode;

  return (
    <Screen className="btxd">
      <span className="btxd-handle" aria-hidden />
      <div className="btxd-body">
        {tx && account ? (
          <>
            <h1 className="btxd-name">{tx.title}</h1>
            <label className="btxd-memo">
              <input
                className="btxd-memo__input"
                value={memo}
                maxLength={MEMO_MAX}
                placeholder={`메모할 수 있어요 (최대 ${MEMO_MAX}자)`}
                onChange={(e) => setDraft(e.target.value.slice(0, MEMO_MAX))}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
              <Art name="pencil" size={14} className="btxd-memo__pencil" />
            </label>

            <div className="btxd-rows">
              <Row label="거래시간">{fmtFullTime(tx.occurredAt)}</Row>
              <Row label="거래구분">{tx.kind}</Row>
              <Row label="거래금액" className="btxd-row--big">
                <span className={tx.direction === "in" ? "btxd-amount--in" : ""}>
                  {tx.direction === "out" ? "-" : ""}
                  {formatWon(tx.amount)}
                </span>
              </Row>
              {transfer && (
                <div className="btxd-feebox">
                  <Row label="이체금액">{formatWon(tx.amount)}</Row>
                  <Row label="수수료">{formatWon(tx.fee)}</Row>
                </div>
              )}
              <Row label="거래 후 잔액">{formatWon(tx.balanceAfter)}</Row>
              {transfer && (
                <Row label="입금계좌">
                  <span className="btxd-bankstack">
                    <span>{tx.bankShort}</span>
                    <span className="btxd-acctnum">{tx.accountNumber}</span>
                  </span>
                </Row>
              )}
              {transfer && <Row label="받는 분에게 표기">{tx.recipientDisplay ?? tx.title}</Row>}
            </div>

            {transfer && (
              <button type="button" className="btxd-split">
                1/N 빵나누기
              </button>
            )}
          </>
        ) : (
          failed && <p className="btxd-empty">거래내역을 찾을 수 없습니다.</p>
        )}
      </div>
      <div className="btxd-bottom">
        <IconButton name="share" label="공유" className="btxd-bottom__share" />
        <button type="button" className="b-btn-primary btxd-confirm" onClick={confirm}>
          확인
        </button>
      </div>
      {toast.node}
    </Screen>
  );
}

function ReceiptRow({ labels, values }: { labels: string[]; values: ReactNode[] }) {
  return (
    <div className="btxr-row">
      <span className="btxr-row__label">
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </span>
      <span className="btxr-row__value">
        {values.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </span>
    </div>
  );
}

export function BeanTxReceipt() {
  const { id = "" } = useParams();
  const { back } = useNav();
  const { data, failed } = useTx(id);
  useLoadingWhile(!data && !failed);

  const tx = data?.transaction;
  const account = data?.account;
  const ok = !!(tx && account && tx.bankCode);

  return (
    <Screen className="btxr">
      <div className="b-header btxr-header">
        <IconButton name="close" label="닫기" onClick={() => back()} />
        <IconButton name="download" label="저장" />
      </div>
      <div className="btxr-body">
        {ok && tx && account ? (
          <>
            <div className="btxr-brandrow">
              <span className="btxr-brand">콩뱅크</span>
              <span className="btxr-badge" aria-hidden>
                콩
              </span>
            </div>
            <div className="btxr-titlerow">
              <h2 className="btxr-title">이체확인증</h2>
              <span className="btxr-stamp">{PRACTICE_MARK}</span>
            </div>
            <div className="btxr-amountrow">
              <span className="btxr-amount__label">금액</span>
              <span className="btxr-amount__value">{formatWon(tx.amount)}</span>
            </div>
            <div className="btxr-rows">
              <ReceiptRow labels={["이체일시"]} values={[fmtFullTime(tx.occurredAt)]} />
              <ReceiptRow
                labels={["출금 계좌번호", "예금주"]}
                values={[maskAccountNumber(formatAccountNumber(account.bankCode, account.number)), account.ownerName]}
              />
              <ReceiptRow
                labels={["입금 계좌번호", "받는분(기관명)"]}
                values={[`${tx.bankShort} ${tx.accountNumber}`, tx.holderName ?? tx.title]}
              />
              <ReceiptRow labels={["수수료"]} values={[formatWon(tx.fee)]} />
              <ReceiptRow labels={["받는 분에게 표기"]} values={[tx.recipientDisplay ?? tx.title]} />
              <ReceiptRow labels={["나에게 표기"]} values={[tx.myDisplay ?? tx.holderName ?? tx.title]} />
            </div>
            <p className="btxr-disclaimer">본 화면은 연습용으로 제작되었으며 실제 거래와 무관합니다.</p>
          </>
        ) : (
          (failed || data) && <p className="btxr-empty">이체확인증을 발급할 수 없는 거래입니다.</p>
        )}
      </div>
    </Screen>
  );
}
