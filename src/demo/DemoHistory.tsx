import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Account, Transaction, TxList } from "../api/types";
import Sheet from "../components/Sheet";
import { Art, Header, HeaderNav, IconButton, Screen, Toggle } from "./common";
import { fmtDate, fmtListTime, fmtMonth, formatAccountNumber, formatAmount } from "./bank";
import { useLoadingWhile, withLoading } from "./loading";
import { useNav } from "./nav";
import { useDataVersion } from "./notify";
import "./demo-history.css";

type Months = 1 | 3 | 6 | 12;
type TxType = "all" | "in" | "out";
type Order = "desc" | "asc";
type Filter = { months: Months; type: TxType; order: Order };
type Mode = "list" | "calendar";

const DEFAULT_FILTER: Filter = { months: 3, type: "all", order: "desc" };
const MONTHS: Months[] = [1, 3, 6, 12];
const TYPE_LABEL: Record<TxType, string> = { all: "전체", in: "입금", out: "출금" };
const ORDER_LABEL: Record<Order, string> = { desc: "최신순", asc: "과거순" };
const STATUS_LABEL: Partial<Record<Transaction["status"], string>> = { cancel: "취소", canceled: "취소완료" };
const SCROLL_TOP_AFTER = 150;
const PAGE = 20;
const DETAIL_DIM_MS = 400;
const BAR_INSET_TOP = 27.5;
const BAR_INSET_BOTTOM = 34;
const BAR_MIN = 36;
const BAR_HIDE_MS = 650;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

type View = { filter: Filter; showBalance: boolean; collapsed: string[]; mode: Mode; shown: number; scrollTop: number };

// Kept per history entry so coming back from a detail screen restores the list
// exactly as it was left (filter, toggles, scroll) instead of reloading it.
const views = new Map<string, View>();
const accountCache = new Map<string, Account>();
const listCache = new Map<string, TxList>();
const listKey = (accountId: string, f: Filter) => `${accountId}|${f.months}|${f.type}|${f.order}`;

const fetchAccount = (id: string) => api.account(id).then((a) => (accountCache.set(id, a), a));
const fetchList = (id: string, f: Filter) => api.transactions(id, f).then((l) => (listCache.set(listKey(id, f), l), l));

function groupByMonth(items: Transaction[]) {
  const groups: { month: string; items: Transaction[] }[] = [];
  for (const tx of items) {
    const month = fmtMonth(tx.occurredAt);
    const last = groups[groups.length - 1];
    if (last?.month === month) last.items.push(tx);
    else groups.push({ month, items: [tx] });
  }
  return groups;
}

function ProductName({ name }: { name: string }) {
  return (
    <>
      {name.split(/([A-Za-z]+)/).map((part, i) =>
        /^[A-Za-z]+$/.test(part) ? (
          <span key={i} className="hist-acct__latin">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}

function Won({ value, className }: { value: string; className: string }) {
  return (
    <span className={className}>
      <b>{value}</b>
      <i>원</i>
    </span>
  );
}

function TxRow({ tx, showBalance, onOpen }: { tx: Transaction; showBalance: boolean; onOpen: (tx: Transaction) => void }) {
  const status = STATUS_LABEL[tx.status];
  return (
    <button type="button" className={`hist-row ${showBalance ? "" : "hist-row--compact"}`} onClick={() => onOpen(tx)}>
      <span className="hist-row__meta">
        <span className="hist-row__time">{fmtListTime(tx.occurredAt)}</span>
        <span className="hist-row__kind">{tx.kind}</span>
        {status && <span className="hist-row__status">{status}</span>}
      </span>
      <span className="hist-row__title">
        {tx.title.split(/(_)/).map((part, i) =>
          part === "_" ? (
            <span key={i} className="hist-row__us">
              _
            </span>
          ) : (
            part
          )
        )}
      </span>
      <Won
        className={`hist-row__amount ${tx.direction === "in" ? "hist-row__amount--in" : ""}`}
        value={`${tx.direction === "in" ? "+" : "-"}${formatAmount(tx.amount)}`}
      />
      {showBalance && <Won className="hist-row__balance" value={formatAmount(tx.balanceAfter)} />}
    </button>
  );
}

function Choice<T extends string | number>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: T;
  label: (v: T) => string;
  onChange: (v: T) => void;
}) {
  return (
    <div className="hist-fs__seg" role="radiogroup">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={o === value}
          className={`hist-fs__opt ${o === value ? "hist-fs__opt--on" : ""}`}
          onClick={() => onChange(o)}
        >
          {label(o)}
        </button>
      ))}
    </div>
  );
}

function FilterSheet({ open, value, onClose, onApply }: { open: boolean; value: Filter; onClose: () => void; onApply: (f: Filter) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);
  return (
    <Sheet open={open} onClose={onClose} className="hist-fs">
      <div className="hist-fs__head">
        <h2 className="hist-fs__title">조회조건 설정</h2>
        <IconButton name="close" label="닫기" size={24} stroke={1.4} className="hist-fs__close" onClick={onClose} />
      </div>
      <div className="hist-fs__body">
        <section className="hist-fs__group">
          <h3 className="hist-fs__label">조회기간</h3>
          <Choice options={MONTHS} value={draft.months} label={(m) => `${m}개월`} onChange={(months) => setDraft({ ...draft, months })} />
        </section>
        <section className="hist-fs__group">
          <h3 className="hist-fs__label">거래구분</h3>
          <Choice options={["all", "in", "out"] as const} value={draft.type} label={(t) => TYPE_LABEL[t]} onChange={(type) => setDraft({ ...draft, type })} />
        </section>
        <section className="hist-fs__group">
          <h3 className="hist-fs__label">정렬순서</h3>
          <Choice options={["desc", "asc"] as const} value={draft.order} label={(o) => ORDER_LABEL[o]} onChange={(order) => setDraft({ ...draft, order })} />
        </section>
      </div>
      <button type="button" className="d-btn-primary hist-fs__ok" onClick={() => onApply(draft)}>
        확인
      </button>
    </Sheet>
  );
}

function AccountSheet({ open, current, onClose, onPick }: { open: boolean; current: string; onClose: () => void; onPick: (id: string) => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .accounts()
      .then((a) => alive && setAccounts(a))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} className="hist-as">
      <div className="hist-fs__head">
        <h2 className="hist-fs__title">계좌 선택</h2>
        <IconButton name="close" label="닫기" size={24} stroke={1.4} className="hist-fs__close" onClick={onClose} />
      </div>
      <ul className="hist-as__list">
        {accounts.map((a) => (
          <li key={a.id}>
            <button type="button" className={`hist-as__item ${a.id === current ? "hist-as__item--on" : ""}`} onClick={() => onPick(a.id)}>
              <span className="hist-as__name">{a.nickname || a.productName}</span>
              <span className="hist-as__num">
                {a.bankShort} {formatAccountNumber(a.bankCode, a.number)}
              </span>
              <span className="hist-as__bal">{formatAmount(a.balance)}원</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function CalendarView({
  items,
  from,
  to,
  showBalance,
  onOpen,
}: {
  items: Transaction[];
  from: string;
  to: string;
  showBalance: boolean;
  onOpen: (tx: Transaction) => void;
}) {
  const months = useMemo(() => {
    const out: string[] = [];
    const [fy, fm] = from.split("-").map(Number);
    const [ty, tm] = to.split("-").map(Number);
    for (let y = ty, m = tm; y > fy || (y === fy && m >= fm); m === 1 ? ((y -= 1), (m = 12)) : (m -= 1)) {
      out.push(`${y}-${String(m).padStart(2, "0")}`);
    }
    return out;
  }, [from, to]);
  const [idx, setIdx] = useState(0);
  const month = months[Math.min(idx, months.length - 1)] ?? to.slice(0, 7);
  const byDay = useMemo(() => {
    const map = new Map<string, { inSum: number; outSum: number; txs: Transaction[] }>();
    for (const tx of items) {
      const day = tx.occurredAt.slice(0, 10);
      const e = map.get(day) ?? { inSum: 0, outSum: 0, txs: [] };
      if (tx.direction === "in") e.inSum += tx.amount;
      else e.outSum += tx.amount;
      e.txs.push(tx);
      map.set(day, e);
    }
    return map;
  }, [items]);
  const [picked, setPicked] = useState<string | null>(to);
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<null>(lead).fill(null)];
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  const selected = picked?.startsWith(month) ? picked : null;
  const selectedTxs = selected ? (byDay.get(selected)?.txs ?? []) : [];

  return (
    <div className="hist-cal">
      <div className="hist-cal__nav">
        <IconButton name="back" label="이전 달" size={20} className="hist-cal__step" onClick={() => setIdx((i) => Math.min(i + 1, months.length - 1))} />
        <span className="hist-cal__month">{`${y}.${String(m).padStart(2, "0")}`}</span>
        <IconButton name="chevronRight" label="다음 달" size={20} className="hist-cal__step" onClick={() => setIdx((i) => Math.max(i - 1, 0))} />
      </div>
      <div className="hist-cal__grid">
        {WEEKDAYS.map((w) => (
          <span key={w} className="hist-cal__wd">
            {w}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`e${i}`} />;
          const e = byDay.get(day);
          const out = day < from || day > to;
          return (
            <button
              key={day}
              type="button"
              disabled={out}
              className={`hist-cal__day ${day === selected ? "hist-cal__day--on" : ""} ${out ? "hist-cal__day--out" : ""}`}
              onClick={() => setPicked(day)}
            >
              <span className="hist-cal__num">{Number(day.slice(8))}</span>
              {e && e.inSum > 0 && <span className="hist-cal__in">+{formatAmount(e.inSum)}</span>}
              {e && e.outSum > 0 && <span className="hist-cal__outsum">-{formatAmount(e.outSum)}</span>}
            </button>
          );
        })}
      </div>
      {selected &&
        (selectedTxs.length ? (
          selectedTxs.map((tx) => <TxRow key={tx.id} tx={tx} showBalance={showBalance} onOpen={onOpen} />)
        ) : (
          <p className="hist-empty">거래내역이 없습니다.</p>
        ))}
    </div>
  );
}

export default function DemoHistory() {
  const { key } = useLocation();
  return <HistoryScreen key={key} viewKey={key} />;
}

function HistoryScreen({ viewKey: key }: { viewKey: string }) {
  const { accountId = "" } = useParams();
  const { go } = useNav();
  const version = useDataVersion();
  const saved = views.get(key);

  const [filter, setFilter] = useState<Filter>(saved?.filter ?? DEFAULT_FILTER);
  const [showBalance, setShowBalance] = useState(saved?.showBalance ?? true);
  const [collapsed, setCollapsed] = useState<string[]>(saved?.collapsed ?? []);
  const [mode, setMode] = useState<Mode>(saved?.mode ?? "list");
  const [account, setAccount] = useState<Account | null>(() => (saved && accountCache.get(accountId)) || null);
  const [list, setList] = useState<TxList | null>(() => (saved && listCache.get(listKey(accountId, filter))) || null);
  const [failed, setFailed] = useState(false);
  const [sheet, setSheet] = useState<"filter" | "account" | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [shown, setShown] = useState(saved?.shown ?? PAGE);
  const [bar, setBar] = useState<{ top: number; height: number; on: boolean } | null>(null);
  const barTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(saved?.scrollTop ?? 0);
  const restored = useRef(false);
  const filterRef = useRef(filter);

  useLoadingWhile(!list && !failed);

  useEffect(() => {
    let alive = true;
    fetchAccount(accountId)
      .then((a) => alive && setAccount(a))
      .catch(() => {});
    fetchList(accountId, filterRef.current)
      .then((l) => {
        if (!alive) return;
        setList(l);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [accountId, version]);

  useEffect(() => {
    views.set(key, { filter, showBalance, collapsed, mode, shown, scrollTop: scrollTop.current });
  }, [key, filter, showBalance, collapsed, mode, shown]);

  useEffect(() => () => clearTimeout(barTimer.current), []);

  const flashBar = useCallback((el: HTMLDivElement) => {
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) return setBar(null);
    const track = el.clientHeight - BAR_INSET_TOP - BAR_INSET_BOTTOM;
    const height = Math.max(BAR_MIN, (track * el.clientHeight) / el.scrollHeight);
    const top = BAR_INSET_TOP + (Math.min(Math.max(el.scrollTop, 0), max) / max) * (track - height);
    setBar({ top, height, on: true });
    clearTimeout(barTimer.current);
    barTimer.current = setTimeout(() => setBar((b) => b && { ...b, on: false }), BAR_HIDE_MS);
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!list || !el || restored.current) return;
    restored.current = true;
    el.scrollTop = scrollTop.current;
    setScrolled(el.scrollTop > SCROLL_TOP_AFTER);
    if (el.scrollTop > 0) flashBar(el);
  }, [list, flashBar]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    scrollTop.current = el.scrollTop;
    const v = views.get(key);
    if (v) v.scrollTop = el.scrollTop;
    setScrolled(el.scrollTop > SCROLL_TOP_AFTER);
    flashBar(el);
  };

  const applyFilter = async (next: Filter) => {
    setSheet(null);
    try {
      const l = await withLoading(() => fetchList(accountId, next));
      filterRef.current = next;
      setFilter(next);
      setList(l);
      setCollapsed([]);
      setShown(PAGE);
      scrollRef.current?.scrollTo({ top: 0 });
    } catch {
      setFailed(true);
    }
  };

  const openTx = useCallback((tx: Transaction) => go(`/tx/${tx.id}`, { loading: DETAIL_DIM_MS }), [go]);
  const toggleMonth = (month: string) =>
    setCollapsed((c) => (c.includes(month) ? c.filter((m) => m !== month) : [...c, month]));

  const items = useMemo(() => {
    const all = list?.items ?? [];
    const q = query.trim();
    return q ? all.filter((tx) => tx.title.includes(q) || tx.kind.includes(q)) : all;
  }, [list, query]);
  const groups = useMemo(() => groupByMonth(items.slice(0, shown)), [items, shown]);

  return (
    <Screen className="hist">
      <Header
        title="거래내역조회"
        className="hist-header"
        right={
<HeaderNav before={<IconButton name="chatbot" label="챗봇" />} onHome={() => go("/")} />
        }
      />
      <div className="hist-scroll" ref={scrollRef} onScroll={onScroll}>
        {account && (
          <>
            <section className="hist-acct">
              <div className="hist-acct__name">
                <ProductName name={account.productName} />
                <Art name="pencil" className="hist-acct__pencil" />
              </div>
              <button type="button" className="hist-acct__num" onClick={() => setSheet("account")}>
                {formatAccountNumber(account.bankCode, account.number)}
                <Art name="chevronDown" size={24} stroke={1.25} className="hist-acct__chev" />
              </button>
              <IconButton name="gear" label="계좌관리" className="hist-acct__gear" />
              <Won className="hist-acct__balance" value={formatAmount(account.balance)} />
              <p className="hist-acct__avail">
                <span>출금가능금액</span>
                <Won className="hist-acct__availamt" value={formatAmount(account.available)} />
              </p>
              <div className="hist-acct__actions">
                <button type="button" className="hist-acct__btn" onClick={() => go("/send")}>
                  이체
                </button>
                <button type="button" className="hist-acct__btn">
                  모으기
                </button>
                <button type="button" className="hist-acct__btn">
                  ATM/창구출금
                </button>
              </div>
            </section>

            <div className="hist-filter">
              <IconButton
                name="searchWide"
                label="검색"
                className="hist-filter__search"
                onClick={() => {
                  setSearching((s) => !s);
                  setQuery("");
                }}
              />
              <button type="button" className="hist-filter__cond" onClick={() => setSheet("filter")}>
                {[`${filter.months}개월`, TYPE_LABEL[filter.type], ORDER_LABEL[filter.order]].map((t, i) => (
                  <Fragment key={t}>
                    {i > 0 && <span className="hist-filter__dot">•</span>}
                    {t}
                  </Fragment>
                ))}
                <Art name="chevronDown" size={20} stroke={1.5} className="hist-filter__chev" />
              </button>
              <span className="hist-filter__sep" />
              <IconButton
                name="listView"
                label="목록으로 보기"
                className={`hist-filter__mode ${mode === "list" ? "hist-filter__mode--on" : ""}`}
                onClick={() => setMode("list")}
              />
              <IconButton
                name="calendar"
                label="달력으로 보기"
                className={`hist-filter__mode hist-filter__cal ${mode === "calendar" ? "hist-filter__mode--on" : ""}`}
                onClick={() => setMode("calendar")}
              />
            </div>
          </>
        )}

        {searching && (
          <div className="hist-search">
            <input
              className="hist-search__input"
              value={query}
              autoFocus
              placeholder="거래내용 검색"
              onChange={(e) => {
                setQuery(e.target.value);
                setShown(PAGE);
              }}
            />
            <IconButton
              name="close"
              label="검색 닫기"
              size={18}
              stroke={1.6}
              className="hist-search__close"
              onClick={() => {
                setSearching(false);
                setQuery("");
              }}
            />
          </div>
        )}

        {list && (
          <>
            <div className="hist-range">
              <span className="hist-range__dates">
                {fmtDate(list.from)} ~ {fmtDate(list.to)}
              </span>
              <span className="hist-range__label">잔액표기</span>
              <Toggle checked={showBalance} onChange={setShowBalance} label="잔액표기" className="hist-range__toggle" />
            </div>

            {mode === "calendar" ? (
              <CalendarView items={items} from={list.from} to={list.to} showBalance={showBalance} onOpen={openTx} />
            ) : groups.length === 0 ? (
              <p className="hist-empty">조회된 거래내역이 없습니다.</p>
            ) : (
              <>
                {groups.map((g) => {
                  const open = !collapsed.includes(g.month);
                  return (
                    <section key={g.month} className="hist-month">
                      <button
                        type="button"
                        className={`hist-month__head ${open ? "" : "hist-month__head--closed"}`}
                        aria-expanded={open}
                        onClick={() => toggleMonth(g.month)}
                      >
                        <span>{g.month}</span>
                        <Art name={open ? "chevronUp" : "chevronDown"} size={24} stroke={1.35} className="hist-month__chev" />
                      </button>
                      {open && g.items.map((tx) => <TxRow key={tx.id} tx={tx} showBalance={showBalance} onOpen={openTx} />)}
                    </section>
                  );
                })}
                {items.length > shown && (
                  <button type="button" className="hist-more" onClick={() => setShown((n) => n + PAGE)}>
                    + 더보기
                  </button>
                )}
              </>
            )}
          </>
        )}
        {failed && !list && <p className="hist-empty">거래내역을 불러오지 못했습니다.</p>}
      </div>

      {bar && (
        <span
          className={`hist-bar ${bar.on ? "hist-bar--on" : ""}`}
          style={{ transform: `translateY(${bar.top}px)`, height: bar.height }}
          aria-hidden
        />
      )}

      <button
        type="button"
        className={`hist-top ${scrolled ? "hist-top--shown" : ""}`}
        aria-label="맨 위로"
        tabIndex={scrolled ? 0 : -1}
        onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
      >
        <Art name="arrowUp" />
      </button>

      <FilterSheet open={sheet === "filter"} value={filter} onClose={() => setSheet(null)} onApply={applyFilter} />
      <AccountSheet
        open={sheet === "account"}
        current={accountId}
        onClose={() => setSheet(null)}
        onPick={(id) => {
          setSheet(null);
          if (id !== accountId) go(`/history/${id}`, { replace: true });
        }}
      />
    </Screen>
  );
}
