import { useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { TransferResult } from "../api/types";
import { Art, Screen } from "./common";
import { accountTail, fmtFullTime, formatAccountNumber, formatAmount, formatWon } from "./bank";
import { useNav } from "./nav";
import type { SendDraft } from "./send/types";
import Sheet from "../components/Sheet";
import "./bean-done.css";

type DoneState = { result: TransferResult; draft: SendDraft } | null;

export default function BeanDone() {
  const state = useLocation().state as DoneState;
  if (!state?.result || !state.draft) return <Navigate to="/" replace />;
  return <DoneView result={state.result} draft={state.draft} />;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bd-field">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function DoneView({ result, draft }: { result: TransferResult; draft: SendDraft }) {
  const { go } = useNav();
  const { transaction: t, account } = result;
  const [sheetOpen, setSheetOpen] = useState(false);

  const bankShort = t.bankShort ?? draft.bankShort;
  const bankCode = t.bankCode ?? draft.bankCode;
  const accountNumber = t.accountNumber ?? draft.accountNumber;
  const holderName = t.holderName ?? draft.holderName;
  const recipientDisplay = t.recipientDisplay ?? draft.recipientDisplay;
  const myDisplay = t.myDisplay ?? draft.myDisplay;
  const myAccountLabel = `${account.ownerName}의 통장(${accountTail(account.number)})`;

  return (
    <Screen className="bd">
      <div className="bd-card">
        <strong className="bd-card__title">출금 {formatWon(t.amount)}</strong>
        <span className="bd-card__line">
          {account.productName}({accountTail(account.number)}) → {holderName}
        </span>
        <span className="bd-card__line">잔액 {formatWon(account.balance)}</span>
      </div>

      <div className="bd-body">
        <Art name="checkCircle" size={64} className="bd-check" />

        <p className="bd-headline">
          <span className="bd-headline__to">{holderName}님에게</span>
          <span className="bd-headline__amount">
            {formatAmount(t.amount)}원<span className="bd-headline__rest"> 보냈어요</span>
          </span>
        </p>

        <button type="button" className="bd-acct" onClick={() => go(`/tx/${t.id}`)}>
          {bankShort} {formatAccountNumber(bankCode, accountNumber)}
          <Art name="chevronRight" size={14} stroke={1.8} />
        </button>

        <button type="button" className="bd-memo">
          <span aria-hidden>💬</span> 메모입력..
        </button>

        <button type="button" className="bd-ad">
          <span className="bd-ad__tag">AD</span>
          <span className="bd-ad__text">
            <span className="bd-ad__sub">요즘 많이 찾는 그거!</span>
            <strong className="bd-ad__title">둘러보러 바로가기</strong>
          </span>
          <Art name="tileCoin" size={42} className="bd-ad__art" />
        </button>
      </div>

      <button type="button" className="bd-peek" aria-label="상세 내역 보기" onClick={() => setSheetOpen(true)}>
        <span className="bd-peek__handle" aria-hidden />
      </button>

      <div className="bd-bottom">
        <button type="button" className="bd-share" aria-label="공유">
          <Art name="arrowUp" size={20} stroke={2} />
        </button>
        <button type="button" className="b-btn-primary bd-confirm" onClick={() => go("/", { replace: true })}>
          확인
        </button>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} className="bd-sheet">
        <span className="bd-sheet__handle" aria-hidden />
        <div className="bd-sheet__head">
          <span className="bd-sheet__name">
            {holderName} <Art name="star" size={17} stroke={1.5} />
          </span>
          <span className="bd-sheet__date">{fmtFullTime(t.occurredAt)}</span>
        </div>
        <div className="bd-sheet__actions">
          <button type="button" className="bd-sheet__btn">
            <Art name="arrowUp" size={16} stroke={1.9} />
            공유하기
          </button>
          <button
            type="button"
            className="bd-sheet__btn"
            onClick={() => {
              setSheetOpen(false);
              go(`/tx/${t.id}/receipt`);
            }}
          >
            <Art name="listView" size={16} stroke={1.5} />
            이체확인증
          </button>
        </div>
        <dl className="bd-fields">
          <Field label="받는계좌">
            {bankShort} {formatAccountNumber(bankCode, accountNumber)}
          </Field>
          <Field label="보낸금액">{formatWon(t.amount)}</Field>
          <Field label="수수료">{t.fee ? formatWon(t.fee) : "면제"}</Field>
          <Field label="받는분에게 표기">{recipientDisplay}</Field>
          <Field label="나에게 표기">{myDisplay}</Field>
          <Field label="출금계좌">{myAccountLabel}</Field>
          <Field label="출금 후 잔액">{formatWon(account.balance)}</Field>
        </dl>
      </Sheet>
    </Screen>
  );
}
