import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ApiError, api } from "../../api/client";
import type { Bank, Recipient } from "../../api/types";
import Sheet from "../../components/Sheet";
import { OVERLAY_ROOT_ID } from "../../components/PhoneFrame";
import { Art, BankBadge, IconButton, Screen, useBanks } from "../common";
import { formatAccountNumber } from "../bank";
import { hideLoading, showLoading, sleep } from "../loading";
import type { RecipientStepProps } from "./types";
import "./send-recipient.css";

type ListTab = "account" | "friend";

const MIN_DIGITS = 6;
const MAX_DIGITS = 16;
const LOOKUP_MIN_MS = 950;
const LOADING_TAIL_MS = 650;
const MANUAL_SLOT_AFTER = 6;

const keyOf = (r: { bankCode: string; accountNumber: string }) => `${r.bankCode}:${r.accountNumber}`;

export default function SendRecipient({ onBack, onPicked }: RecipientStepProps) {
  const banks = useBanks();
  const [tab, setTab] = useState<ListTab>("account");
  const [rows, setRows] = useState<Recipient[] | null>(null);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [bankCode, setBankCode] = useState<string | null>(null);
  const [number, setNumber] = useState("");

  // Both tabs read the same recent-transfer list here; the reference app's
  // friend tab is a different data source we don't model.
  useEffect(() => {
    let alive = true;
    api
      .recipients("recent")
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [reload]);

  const visibleRows = useMemo(() => {
    const q = query.trim();
    const qDigits = q.replace(/\D/g, "");
    return (rows ?? []).filter((r) => {
      if (!q) return true;
      return r.holderName.includes(q) || (r.bankName ?? "").includes(q) || (!!qDigits && r.accountNumber.includes(qDigits));
    });
  }, [rows, query]);

  const lookup = async (code: string, account: string) => {
    setBusy(true);
    showLoading();
    try {
      const [result] = await Promise.all([api.lookup(code, account), sleep(LOOKUP_MIN_MS)]);
      onPicked(result);
      setTimeout(hideLoading, LOADING_TAIL_MS);
    } catch (e) {
      hideLoading();
      setBusy(false);
      setError(e instanceof ApiError ? e.message : "일시적인 오류로 계좌를 조회하지 못했습니다.");
    }
  };

  const pick = (r: Recipient) => {
    if (busy) return;
    void lookup(r.bankCode, r.accountNumber);
  };

  const toggleFavorite = async (r: Recipient) => {
    setRows((list) => list?.map((x) => (keyOf(x) === keyOf(r) ? { ...x, favorite: !r.favorite } : x)) ?? null);
    try {
      await api.setFavorite(r.bankCode, r.accountNumber, !r.favorite);
    } finally {
      setReload((n) => n + 1);
    }
  };

  const bank = banks.find((b) => b.code === bankCode);
  const manualReady = number.length >= MIN_DIGITS && !!bank && !busy;

  const submitManual = () => {
    if (!manualReady || !bank) return;
    setManualOpen(false);
    void lookup(bank.code, number);
  };

  const closeManual = () => {
    setManualOpen(false);
    setBankCode(null);
    setNumber("");
  };

  return (
    <Screen className="bsr">
      <div className="bsr-topbar">
        <IconButton name="close" label="닫기" size={23} stroke={1.7} onClick={onBack} />
      </div>

      <div className="bsr-head">
        <h1 className="bsr-title">이체</h1>
        <button type="button" className="bsr-ai">
          <Art name="sparkle" size={14} />
          AI 이체
        </button>
      </div>

      <div className="bsr-search">
        <Art name="search" size={19} stroke={2} className="bsr-search__icon" />
        <input
          className="bsr-search__input"
          value={query}
          placeholder="받는사람 이름 또는 계좌번호"
          aria-label="받는사람 이름 또는 계좌번호"
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="bsr-camera" aria-label="촬영이체">
          <Art name="camera" size={16} stroke={1.8} />
        </button>
      </div>

      <div className="bsr-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "account"} className={`bsr-tab ${tab === "account" ? "bsr-tab--on" : ""}`} onClick={() => setTab("account")}>
          계좌번호
        </button>
        <button type="button" role="tab" aria-selected={tab === "friend"} className={`bsr-tab ${tab === "friend" ? "bsr-tab--on" : ""}`} onClick={() => setTab("friend")}>
          친구
        </button>
      </div>

      <div className="bsr-list">
        <p className="bsr-section">최근 이체</p>

        {rows && visibleRows.length === 0 && <p className="bsr-empty">{query ? "검색 결과가 없어요." : "최근 이체한 계좌가 없어요."}</p>}

        <ul className="bsr-rows">
          {visibleRows.map((r) => (
            <RecipientRow key={keyOf(r)} r={r} bank={banks.find((b) => b.code === r.bankCode)} onPick={() => pick(r)} onStar={() => void toggleFavorite(r)} />
          ))}
        </ul>

        <div className="bsr-manual-slot" style={{ top: `${Math.min(visibleRows.length, MANUAL_SLOT_AFTER) * 92 + 46}px` }}>
          <button type="button" className="bsr-manual" onClick={() => setManualOpen(true)}>
            <span className="bsr-manual__plus">+</span>계좌번호 직접입력
          </button>
        </div>
      </div>

      <Sheet open={manualOpen} onClose={closeManual} className="bsr-manualsheet">
        <div className="bsr-manualsheet__head">
          <h3>계좌번호 직접입력</h3>
          <IconButton name="close" label="닫기" size={22} stroke={1.5} onClick={closeManual} />
        </div>
        <div className="bsr-bankgrid">
          {banks.map((b) => (
            <button key={b.code} type="button" className={`bsr-bankcell ${b.code === bankCode ? "bsr-bankcell--on" : ""}`} onClick={() => setBankCode(b.code)}>
              <BankBadge bank={b} size={32} />
              <span>{b.short}</span>
            </button>
          ))}
        </div>
        <label className="bsr-numfield">
          <span className="bsr-numfield__label">계좌번호</span>
          <input
            className="bsr-numfield__input"
            value={number}
            inputMode="numeric"
            autoComplete="off"
            aria-label="계좌번호"
            placeholder="계좌번호 입력"
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").slice(0, MAX_DIGITS))}
          />
        </label>
        <button type="button" className="b-btn-primary bsr-manualsheet__submit" disabled={!manualReady} onClick={submitManual}>
          확인
        </button>
      </Sheet>

      {error && <ErrorDialog message={error} onClose={() => setError(null)} />}
    </Screen>
  );
}

function RecipientRow({ r, bank, onPick, onStar }: { r: Recipient; bank?: Bank; onPick: () => void; onStar: () => void }) {
  return (
    <li className="bsr-row">
      <button type="button" className="bsr-row__main" onClick={onPick}>
        <span className={`bsr-row__badge ${bank?.mark.length === 1 ? "bsr-row__badge--glyph" : ""}`}>
          <BankBadge bank={bank} size={32} glyphScale={21 / 32} />
        </span>
        <span className="bsr-row__text">
          <span className="bsr-row__name">{r.holderName}</span>
          <span className="bsr-row__acct">
            <span className="bsr-row__bank">{r.bankShort}</span> <span className="bsr-row__num">{formatAccountNumber(r.bankCode, r.accountNumber)}</span>
          </span>
        </span>
      </button>
      {!r.mine && (
        <button type="button" className={`bsr-row__star ${r.favorite ? "bsr-row__star--on" : ""}`} aria-label={r.favorite ? "빠른 이체 해제" : "빠른 이체 등록"} aria-pressed={r.favorite} onClick={onStar}>
          <Art name={r.favorite ? "starFilled" : "star"} size={20} stroke={2} />
        </button>
      )}
    </li>
  );
}

function ErrorDialog({ message, onClose }: { message: string; onClose: () => void }) {
  const root = document.getElementById(OVERLAY_ROOT_ID);
  if (!root) return null;
  return createPortal(
    <div className="bsr-alert" role="alertdialog" aria-modal="true">
      <div className="bsr-alert__box">
        <p className="bsr-alert__msg">{message}</p>
        <button type="button" className="bsr-alert__ok" onClick={onClose} autoFocus>
          확인
        </button>
      </div>
    </div>,
    root
  );
}
