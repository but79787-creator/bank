import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api } from "../api/client";
import type { TransferResult } from "../api/types";
import { Art, Header, HeaderNav, Screen, UNSUPPORTED, useToast } from "./common";
import { formatAccountNumber, formatAmount, formatWon } from "./bank";
import { useLoadingWhile } from "./loading";
import { useNav } from "./nav";
import { emitDataChanged } from "./notify";
import type { SendDraft } from "./send/types";
import "./demo-done.css";

type DoneState = { result: TransferResult; draft: SendDraft } | null;

const ENTER_MS = 340;
const LEAVE_COLLAPSE_MS = 170;
const LEAVE_WIPE_MS = 320;
const LEAVE_MS = 430;

export default function DemoDone() {
  const state = useLocation().state as DoneState;
  if (!state?.result || !state.draft) return <Navigate to="/" replace />;
  return <DoneView result={state.result} draft={state.draft} />;
}

function DoneView({ result, draft }: { result: TransferResult; draft: SendDraft }) {
  const { go } = useNav();
  const toast = useToast();
  const { transaction: t, account } = result;
  const [entering, setEntering] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [wiping, setWiping] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const leaveTimers = useRef<number[]>([]);
  const bankCode = t.bankCode ?? draft.bankCode;
  const accountNumber = t.accountNumber ?? draft.accountNumber;

  useLoadingWhile(entering);

  useEffect(() => {
    const timer = setTimeout(() => setEntering(false), ENTER_MS);
    const timers = leaveTimers.current;
    return () => {
      clearTimeout(timer);
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .recipients("fast")
      .then((list) => alive && setFavorite(list.some((r) => r.bankCode === bankCode && r.accountNumber === accountNumber)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [bankCode, accountNumber]);

  const toggleFavorite = async () => {
    const next = !favorite;
    setFavorite(next);
    try {
      await api.setFavorite(bankCode, accountNumber, next);
      emitDataChanged();
    } catch {
      setFavorite(!next);
    }
  };

  const share = () => toast.show(UNSUPPORTED);

  const leave = (to: string, replace = false) => {
    if (leaveTimers.current.length) return;
    leaveTimers.current = [
      window.setTimeout(() => setExpanded(false), LEAVE_COLLAPSE_MS),
      window.setTimeout(() => setWiping(true), LEAVE_WIPE_MS),
    ];
    go(to, { replace, loading: LEAVE_MS });
  };

  return (
    <>
      {entering && (
        <div className="dn-under" aria-hidden>
          <span className="dn-under__title">이체</span>
          <span className="dn-under__cancel">취소</span>
        </div>
      )}
      <Screen className={`dn ${entering ? "dn--enter" : ""} ${wiping ? "dn--wipe" : ""}`}>
        <div className="dn-page">
          <Header
            className="dn-header"
            title="이체"
            onBack={false}
            right={<HeaderNav onHome={() => leave("/", true)} />}
          />

          <div className="dn-art" aria-hidden>
            <span className="dn-art__figure" />
            <Art name="mascotDot" size={45} className="dn-art__coin" />
          </div>

          <p className="dn-headline">
            <span className="dn-headline__to">{t.holderName ?? draft.holderName} 님께</span>
            <span className="dn-headline__amount">
              {formatAmount(t.amount)}
              <span className="dn-headline__unit">원</span>
            </span>
            <span className="dn-headline__done">이체가 완료되었습니다.</span>
          </p>

          <div className="dn-chip">
            <span className="dn-chip__bank">{t.bankName ?? draft.bankName}</span>
            <span className="dn-chip__number">{formatAccountNumber(bankCode, accountNumber)}</span>
            <button
              type="button"
              className={`dn-chip__star ${favorite ? "dn-chip__star--on" : ""}`}
              aria-label={favorite ? "자주쓰는 계좌 해제" : "자주쓰는 계좌 등록"}
              aria-pressed={favorite}
              onClick={toggleFavorite}
            >
              <Art name={favorite ? "starFilled" : "star"} size={23} stroke={1.5} />
            </button>
          </div>

          {!expanded && (
            <div className="dn-share">
              <button type="button" className="dn-share__btn">
                <Art name="mail" />
                메시지카드
              </button>
              <button type="button" className="dn-share__btn" onClick={share}>
                <Art name="share" size={18} stroke={1.6} />
                공유하기
              </button>
            </div>
          )}

          <section className="dn-detail">
            <button type="button" className="dn-detail__toggle" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
              이체 상세정보
              <svg width="12" height="7" viewBox="0 0 12 7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M1 1l5 5 5-5" />
              </svg>
            </button>
            {expanded && (
              <dl className="dn-rows">
                <div className="dn-row">
                  <dt>출금계좌</dt>
                  <dd className="dn-row__num">
                    <span className="dn-row__bank">{account.bankShort} </span>
                    {formatAccountNumber(account.bankCode, account.number)}
                  </dd>
                </div>
                <div className="dn-row">
                  <dt>출금후 잔액</dt>
                  <dd className="dn-row__num">
                    {formatAmount(account.balance)}
                    <span className="dn-row__unit">원</span>
                  </dd>
                </div>
                <div className="dn-row">
                  <dt>받는 분 통장 표시</dt>
                  <dd>{t.recipientDisplay ?? draft.recipientDisplay}</dd>
                </div>
                <div className="dn-row">
                  <dt>내 통장 표시</dt>
                  <dd>{t.myDisplay ?? draft.myDisplay}</dd>
                </div>
                {t.memo && (
                  <div className="dn-row">
                    <dt>메모</dt>
                    <dd>{t.memo}</dd>
                  </div>
                )}
                <div className="dn-row">
                  <dt>수수료</dt>
                  <dd>{t.fee ? formatWon(t.fee) : "면제"}</dd>
                </div>
              </dl>
            )}
          </section>

          <div className="dn-actions">
            <button type="button" className="dn-actions__btn" onClick={() => leave("/send")}>
              추가이체
            </button>
            <button type="button" className="dn-actions__btn" onClick={() => leave(`/history/${encodeURIComponent(account.id)}`)}>
              거래내역조회
            </button>
          </div>

          {!expanded && (
            <>
              <p className="dn-notice">
                <span className="dn-notice__icon" aria-hidden>
                  !
                </span>
                다른 은행 계좌로 이체 시 입금 은행의 사정에 따라 해당 계좌의 입금이 다소 지연될 수 있습니다.
              </p>
              <div className="dn-promo">
                <div className="dn-promo__text">
                  <span className="dn-promo__sub">비밀번호 없이 더 간편하게</span>
                  <strong className="dn-promo__title">생체인증으로 이체해 보세요</strong>
                </div>
                <Art name="placeholderArt" size={72} className="dn-promo__art" />
              </div>
            </>
          )}

          <div className="dn-bottom">
            <button type="button" className="d-btn-primary" onClick={() => leave("/", true)}>
              확인
            </button>
          </div>
        </div>
        {toast.node}
      </Screen>
    </>
  );
}
