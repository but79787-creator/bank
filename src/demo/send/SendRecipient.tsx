import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from "react";
import { createPortal } from "react-dom";
import { ApiError, api } from "../../api/client";
import type { Bank, Recipient, RecipientTab } from "../../api/types";
import Sheet from "../../components/Sheet";
import { OVERLAY_ROOT_ID } from "../../components/PhoneFrame";
import { Art, BankBadge, Header, HeaderNav, IconButton, Screen, useBanks } from "../common";
import { formatAccountNumber } from "../bank";
import { hideLoading, showLoading, sleep } from "../loading";
import { useNav } from "../nav";
import { useDataVersion } from "../notify";
import type { RecipientStepProps } from "./types";
import "./send-recipient.css";

const TABS: { key: RecipientTab; label: string }[] = [
  { key: "recent", label: "최근" },
  { key: "frequent", label: "자주쓰는" },
  { key: "fast", label: "빠른" },
  { key: "mine", label: "내계좌" },
];

const EMPTY: Record<RecipientTab, string> = {
  recent: "최근 이체한 계좌가 없어요.",
  frequent: "자주 이체한 계좌가 없어요.",
  fast: "별표로 등록한 빠른 이체 계좌가 없어요.",
  mine: "이체할 수 있는 내 계좌가 없어요.",
};

const MIN_DIGITS = 6;
const MAX_DIGITS = 16;
const DRAG_SNAP = 40;
const FULL_TRAVEL = 221;
const PANEL_DELAY_MS = 120;
const PANEL_ENTER_MS = 220;
const BANK_REVEAL_MS = 430;
const LOOKUP_MIN_MS = 950;
const LOADING_TAIL_MS = 650;

type PanelPos = "hidden" | "peek" | "full";

const keyOf = (r: { bankCode: string; accountNumber: string }) => `${r.bankCode}:${r.accountNumber}`;

export default function SendRecipient({ onBack, onPicked }: RecipientStepProps) {
  const { go } = useNav();
  const banks = useBanks();
  const version = useDataVersion();
  const [number, setNumber] = useState("");
  const [bankCode, setBankCode] = useState<string | null>(null);
  const [picked, setPicked] = useState(false);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bankSheet, setBankSheet] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<RecipientTab>("recent");
  const [rows, setRows] = useState<Recipient[] | null>(null);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(false);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");

  const [pos, setPos] = useState<PanelPos>("hidden");
  const [entering, setEntering] = useState(true);
  const [drag, setDrag] = useState<number | null>(null);
  const dragRef = useRef<{ y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const show = setTimeout(() => setPos((p) => (p === "hidden" ? "peek" : p)), PANEL_DELAY_MS);
    const settle = setTimeout(() => setEntering(false), PANEL_DELAY_MS + PANEL_ENTER_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(settle);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .recipients(tab)
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [tab, version, reload]);

  const bank = banks.find((b) => b.code === bankCode);
  const panelOpen = pos !== "hidden" && !focused && !number && !busy;
  const panelClass = !panelOpen ? "hidden" : pos;
  const ready = number.length >= MIN_DIGITS && !!bank && !busy;

  const visibleRows = useMemo(() => {
    const q = query.trim();
    const qDigits = q.replace(/\D/g, "");
    return (rows ?? []).filter((r) => {
      if (removed.has(keyOf(r))) return false;
      if (!q) return true;
      return r.holderName.includes(q) || (r.bankName ?? "").includes(q) || (!!qDigits && r.accountNumber.includes(qDigits));
    });
  }, [rows, removed, query]);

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
    if (suppressClick.current || busy || editing) return;
    setNumber(r.accountNumber);
    setPicked(true);
    setTimeout(() => setBankCode(r.bankCode), BANK_REVEAL_MS);
    void lookup(r.bankCode, r.accountNumber);
  };

  const submit = () => {
    if (busy || number.length < MIN_DIGITS) return;
    if (!bank) {
      setBankSheet(true);
      return;
    }
    inputRef.current?.blur();
    void lookup(bank.code, number);
  };

  const toggleFavorite = async (r: Recipient) => {
    setRows((list) => list?.map((x) => (keyOf(x) === keyOf(r) ? { ...x, favorite: !r.favorite } : x)) ?? null);
    try {
      await api.setFavorite(r.bankCode, r.accountNumber, !r.favorite);
    } finally {
      setReload((n) => n + 1);
    }
  };

  const changeTab = (t: RecipientTab) => {
    if (t === tab) return;
    setRows(null);
    setTab(t);
    listRef.current?.scrollTo({ top: 0 });
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { y: e.clientY, moved: false };
    suppressClick.current = false;
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    const atTop = (listRef.current?.scrollTop ?? 0) <= 0;
    const canDrag = pos === "peek" || (pos === "full" && dy > 0 && atTop);
    if (!d.moved && (Math.abs(dy) < 6 || !canDrag)) return;
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    setDrag(pos === "peek" ? Math.min(Math.max(dy, -FULL_TRAVEL), 0) : Math.max(dy, 0));
  };

  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d?.moved || drag === null) {
      setDrag(null);
      return;
    }
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    if (pos === "peek" && drag < -DRAG_SNAP) setPos("full");
    else if (pos === "full" && drag > DRAG_SNAP) setPos("peek");
    setDrag(null);
  };

  const onWheel = (e: ReactWheelEvent) => {
    if (pos === "peek" && e.deltaY > 0) setPos("full");
    else if (pos === "full" && e.deltaY < 0 && (listRef.current?.scrollTop ?? 0) <= 0) setPos("peek");
  };

  const headerRight = <HeaderNav onHome={() => go("/", { loading: false, replace: true })} />;

  return (
    <Screen className="sr">
      <Header title="이체" onBack={onBack} right={headerRight} className="sr-header" />

      <div className="sr-head">
        <h2 className="sr-title">누구에게 보낼까요?</h2>
        <button type="button" className="sr-multi">
          여러 건 이체
        </button>
      </div>

      <form
        className="sr-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="sr-field">
          <input
            ref={inputRef}
            className="sr-field__input"
            value={number}
            placeholder="계좌번호"
            inputMode="numeric"
            autoComplete="off"
            aria-label="계좌번호"
            readOnly={busy}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              setPicked(false);
              setNumber(e.target.value.replace(/\D/g, "").slice(0, MAX_DIGITS));
            }}
          />
        </label>

        {bank || (number && !picked) ? (
          <button type="button" className="sr-field sr-bank" onClick={() => !busy && setBankSheet(true)}>
            <span className={bank ? "sr-bank__name" : "sr-bank__placeholder"}>{bank ? bank.name : "은행선택"}</span>
            <Art name="chevronDown" size={22} stroke={1.3} className="sr-bank__chev" />
          </button>
        ) : (
          <div className="sr-links">
            <button type="button" className="sr-link">
              <Art name="camera" className="sr-glyph sr-glyph--camera" />
              촬영이체
            </button>
            <i className="sr-links__sep" />
            <button type="button" className="sr-link">
              <Art name="contact" className="sr-glyph sr-glyph--contact" />
              연락처이체
            </button>
          </div>
        )}
      </form>

      <button type="button" className="d-btn-primary sr-next" disabled={!ready} onClick={submit}>
        다음
      </button>

      <section
        className={`sr-panel sr-panel--${panelClass} ${entering ? "sr-panel--entering" : ""} ${drag !== null ? "sr-panel--drag" : ""}`}
        style={drag !== null ? { transform: `translateY(${(pos === "peek" ? FULL_TRAVEL : 0) + drag}px)` } : undefined}
        aria-hidden={!panelOpen}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <div className="sr-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`sr-tab ${tab === t.key ? "sr-tab--on" : ""}`}
              onClick={() => changeTab(t.key)}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            className="sr-tabs__search"
            aria-label="검색"
            aria-pressed={searching}
            onClick={() => {
              setSearching((s) => !s);
              setQuery("");
            }}
          >
            <Art name="search" size={24} stroke={1.7} />
          </button>
        </div>

        <div className="sr-list" ref={listRef}>
          <div className="sr-tools">
            {searching && (
              <input
                className="sr-search"
                value={query}
                placeholder="이름, 은행, 계좌번호 검색"
                aria-label="받는 분 검색"
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {tab !== "mine" && (
              <button type="button" className="sr-edit" onClick={() => setEditing((v) => !v)}>
                {editing ? (
                  "완료"
                ) : (
                  <>
                    <Art name="edit" className="sr-glyph sr-glyph--edit" />
                    목록편집
                  </>
                )}
              </button>
            )}
          </div>

          {rows && visibleRows.length === 0 && <p className="sr-empty">{query ? "검색 결과가 없어요." : EMPTY[tab]}</p>}

          <ul className="sr-rows">
            {visibleRows.map((r) => (
              <RecipientRow
                key={keyOf(r)}
                r={r}
                bank={banks.find((b) => b.code === r.bankCode)}
                editing={editing}
                onPick={() => pick(r)}
                onStar={() => void toggleFavorite(r)}
                onRemove={() => setRemoved((s) => new Set(s).add(keyOf(r)))}
              />
            ))}
          </ul>
        </div>
      </section>

      <Sheet open={bankSheet} onClose={() => setBankSheet(false)} className="sr-banksheet">
        <div className="sr-banksheet__head">
          <h3>은행 선택</h3>
          <IconButton name="close" label="닫기" size={24} stroke={1.4} onClick={() => setBankSheet(false)} />
        </div>
        <div className="sr-banksheet__grid">
          {banks.map((b) => (
            <button
              key={b.code}
              type="button"
              className={`sr-bankcell ${b.code === bankCode ? "sr-bankcell--on" : ""}`}
              onClick={() => {
                setBankCode(b.code);
                setBankSheet(false);
              }}
            >
              <BankBadge bank={b} size={32} />
              <span>{b.short}</span>
            </button>
          ))}
        </div>
      </Sheet>

      {error && <ErrorDialog message={error} onClose={() => setError(null)} />}
    </Screen>
  );
}


function RecipientRow({
  r,
  bank,
  editing,
  onPick,
  onStar,
  onRemove,
}: {
  r: Recipient;
  bank?: Bank;
  editing: boolean;
  onPick: () => void;
  onStar: () => void;
  onRemove: () => void;
}) {
  return (
    <li className="sr-row">
      <button type="button" className="sr-row__main" onClick={onPick}>
        <span className={`sr-row__badge ${bank?.mark.length === 1 ? "sr-row__badge--glyph" : ""}`}>
          <BankBadge bank={bank} size={32} glyphScale={21 / 32} />
        </span>
        <span className="sr-row__text">
          <span className="sr-row__name">{r.holderName}</span>
          <span className="sr-row__acct">
            <span className="sr-row__bank">{r.bankShort}</span> <span className="sr-row__num">{formatAccountNumber(r.bankCode, r.accountNumber)}</span>
          </span>
        </span>
      </button>
      {editing ? (
        <button type="button" className="sr-row__remove" onClick={onRemove}>
          삭제
        </button>
      ) : (
        !r.mine && (
          <button
            type="button"
            className={`sr-row__star ${r.favorite ? "sr-row__star--on" : ""}`}
            aria-label={r.favorite ? "빠른 이체 해제" : "빠른 이체 등록"}
            aria-pressed={r.favorite}
            onClick={onStar}
          >
            <Art name={r.favorite ? "starFilled" : "star"} size={21} stroke={2} />
          </button>
        )
      )}
    </li>
  );
}

function ErrorDialog({ message, onClose }: { message: string; onClose: () => void }) {
  const root = document.getElementById(OVERLAY_ROOT_ID);
  if (!root) return null;
  return createPortal(
    <div className="sr-alert" role="alertdialog" aria-modal="true">
      <div className="sr-alert__box">
        <p className="sr-alert__msg">{message}</p>
        <button type="button" className="sr-alert__ok" onClick={onClose} autoFocus>
          확인
        </button>
      </div>
    </div>,
    root
  );
}
