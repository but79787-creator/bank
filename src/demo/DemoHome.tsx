import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useNavigationType } from "react-router-dom";
import { api } from "../api/client";
import type { Account, AppInfo } from "../api/types";
import { Art, BankBadge, Screen, UNSUPPORTED, useToast } from "./common";
import { accountTail, formatWon } from "./bank";
import { useLoadingWhile } from "./loading";
import { useNav } from "./nav";
import { useDataVersion } from "./notify";
import "./demo-home.css";

type HomeData = { app: AppInfo; accounts: Account[] };

const GRADE_MARK: Record<string, string> = { 패밀리: "F", 베스트: "B", 그랜드: "G", 프리미엄: "P", MVP: "M" };

const PROMOS = [
  { title: "실습은행으로 월급받고", sub: "연말보너스 300만원 도전하기" },
  { title: "실습은행 X 출판사", sub: "일력·노트·소설집 한정판 받기" },
  { title: "설렘 가득 시그니처 패키지", sub: "실습유스클럽 혜택 크게 돌아왔다" },
  { title: "실습모바일 5G 무제한", sub: "월 2만원대 + 3만원 개통 혜택" },
  { title: "처음 만나는 실습적금", sub: "매일 조금씩 모으고 우대금리 받기" },
  { title: "오늘의 금융 퀴즈 풀고", sub: "실습포인트 최대 500P 받아가기" },
];

const THEME_TABS = [
  { label: "테마", icon: "theme" },
  { label: "주식", icon: "stock" },
  { label: "부동산", icon: "estate" },
] as const;

const MARKET = [
  { name: "코스피", value: "5,067.44", change: "98.96 (1.99%)", up: true },
  { name: "코스닥", value: "662.81", change: "12.75 (1.96%)", up: true },
];
const MARKET_CLOSE = "15:31:28";

const SKELETON_MIN_MS = 550;

let visits = 0;
let noticeDismissed = false;

const BALANCE_KEY = "home.showBalance";
function readShowBalance() {
  try {
    return localStorage.getItem(BALANCE_KEY) !== "0";
  } catch {
    return true;
  }
}
function writeShowBalance(v: boolean) {
  try {
    localStorage.setItem(BALANCE_KEY, v ? "1" : "0");
  } catch {
    return;
  }
}

function useHomeData() {
  const version = useDataVersion();
  const [data, setData] = useState<HomeData | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([api.app(), api.accounts()])
      .then(([app, accounts]) => alive && setData({ app, accounts }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [version]);
  return data;
}


function useReveal(ready: boolean) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const timers = [setTimeout(() => setStage(1), 120), setTimeout(() => setStage(2), 380), setTimeout(() => setStage(3), 700)];
    return () => timers.forEach(clearTimeout);
  }, [ready]);
  return stage;
}

export default function DemoHome() {
  const { go } = useNav();
  const { node: toastNode, show } = useToast();
  const [visit] = useState(() => visits);
  useEffect(
    () => () => {
      visits = visit + 1;
    },
    [visit]
  );
  const navType = useNavigationType();
  const [holdSkeleton, setHoldSkeleton] = useState(() => visit > 0 && navType === "PUSH");
  useEffect(() => {
    if (!holdSkeleton) return;
    const t = setTimeout(() => setHoldSkeleton(false), SKELETON_MIN_MS);
    return () => clearTimeout(t);
  }, [holdSkeleton]);
  const loaded = useHomeData();
  const data = holdSkeleton ? null : loaded;
  useLoadingWhile(visit > 0 && data === null);
  const stage = useReveal(data !== null);
  const [noticeOpen, setNoticeOpen] = useState(!noticeDismissed);

  const main = data?.accounts[0];
  const openHistory = () => main && go(`/history/${main.id}`);
  const dismissNotice = () => {
    noticeDismissed = true;
    setNoticeOpen(false);
  };

  return (
    <>
      <Screen className="hm">
        <header className={`hm-header ${data ? "" : "hm-header--bare"}`}>
          {data && (
            <>
              <button type="button" className="hm-grade" onClick={() => show(UNSUPPORTED)}>
                <span className="hm-grade__mark">{GRADE_MARK[data.app.user.grade] ?? data.app.user.grade.slice(0, 1)}</span>
                {data.app.user.grade}
              </button>
              <button type="button" className="hm-user" onClick={() => show(UNSUPPORTED)}>
                {data.app.user.name}님
                <Art name="chevronRight" size={22} stroke={1.8} />
              </button>
            </>
          )}
          <div className="hm-header__icons">
            <button type="button" className="hm-hicon hm-hicon--bell" aria-label="알림" onClick={() => show(UNSUPPORTED)}>
              <Art name="bell" size={26} stroke={1.6} />
              <i className="hm-hicon__dot" />
            </button>
            <button type="button" className="hm-hicon" aria-label="검색" onClick={() => show(UNSUPPORTED)}>
              <Art name="search" size={25} stroke={1.75} />
            </button>
            <button type="button" className="hm-hicon" aria-label="전체메뉴" onClick={() => show(UNSUPPORTED)}>
              <MenuIcon />
            </button>
          </div>
        </header>

        {data && (
          <div className={`hm-notice ${noticeOpen && stage >= 2 ? "hm-notice--open" : ""}`}>
            <div className="hm-notice__card">
              <p className="hm-notice__title">
                실습은행 모바일 인증서 서비스의
                <br />
                이용 시간 변경 관련 안내
              </p>
              <button type="button" className="hm-notice__more" onClick={() => show(UNSUPPORTED)}>
                자세히 보기
                <Art name="chevronRight" size={14} stroke={1.9} />
              </button>
              <Art name="placeholderArt" size={72} className="hm-notice__art" />
              <button type="button" className="hm-notice__close" aria-label="공지 닫기" onClick={dismissNotice}>
                <Art name="close" size={16} stroke={1.4} />
              </button>
            </div>
          </div>
        )}

        {data && <Promo visit={visit} onOpen={() => show(UNSUPPORTED)} />}

        <button type="button" className="hm-card hm-all" onClick={openHistory}>
          <span className="hm-all__label">내 계좌 전체보기</span>
          <Art name="chevronRight" size={20} stroke={2} />
        </button>

        {main && data ? (
          <AccountCard
            account={main}
            others={data.accounts.slice(1)}
            bank={data.app.bank}
            onOpen={(id) => go(`/history/${id}`)}
            onSend={() => go("/send")}
            toast={show}
          />
        ) : (
          <>
            <div className="hm-skel hm-skel--account" />
            <div className="hm-skel hm-skel--thin" />
          </>
        )}

        {data && stage >= 1 ? <MarketCard now={data.app.now} toast={show} /> : <div className="hm-skel hm-skel--block" />}

        {data && stage >= 3 ? (
          <>
            <button type="button" className="hm-card hm-assets" onClick={() => show(UNSUPPORTED)}>
              <span className="hm-assets__icon" aria-hidden>
                <i />
                <i />
              </span>
              <span className="hm-assets__label">연결을 기다리는 자산이 있어요</span>
              <Art name="chevronRight" size={16} stroke={1.9} />
            </button>
            <div className="hm-quick">
              {[
                ["환율", "환전 우대받기"],
                ["적금", "26주 챌린지"],
                ["포인트", "실습포인트 모으기"],
              ].map(([title, sub]) => (
                <button key={title} type="button" className="hm-card hm-quick__item" onClick={() => show(UNSUPPORTED)}>
                  <span className="hm-quick__title">{title}</span>
                  <span className="hm-quick__sub">{sub}</span>
                  <Art name="mascotDot" size={28} className="hm-quick__art" />
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className={`hm-skel ${stage >= 1 ? "hm-skel--assets" : "hm-skel--block"}`} />
            <div className="hm-quick">
              <div className="hm-skel hm-skel--col" />
              <div className="hm-skel hm-skel--col" />
              <div className="hm-skel hm-skel--col" />
            </div>
          </>
        )}
        <div className="hm-tail" />
      </Screen>
      <TabBar visit={visit} ready={data !== null} toast={show} />
      {toastNode}
    </>
  );
}

function Promo({ visit, onOpen }: { visit: number; onOpen: () => void }) {
  const [shift] = useState(() => (visit === 0 ? 0 : ((visit - 1) * 2) % PROMOS.length));
  const slides = [...PROMOS.slice(shift), ...PROMOS.slice(0, shift)];
  const [index, setIndex] = useState(visit === 0 ? 1 : 0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), 4000);
    return () => clearTimeout(t);
  }, [index, paused, slides.length]);

  const onPointerDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, moved: false };
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 30) setIndex((i) => (i + (dx < 0 ? 1 : slides.length - 1)) % slides.length);
    else onOpen();
  };

  return (
    <section className="hm-promo" aria-roledescription="carousel">
      <div className="hm-promo__viewport" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)}>
        <div className="hm-promo__track" style={{ transform: `translateX(${-index * 100}%)` }}>
          {slides.map((s, i) => (
            <div key={s.title} className="hm-promo__slide" aria-hidden={i !== index}>
              <p className="hm-promo__title">{s.title}</p>
              <p className="hm-promo__sub">{s.sub}</p>
              <Art name="placeholderArt" size={66} className="hm-promo__art" />
            </div>
          ))}
        </div>
      </div>
      <div className="hm-promo__ctrl">
        {slides.map((s, i) => (
          <button key={s.title} type="button" className={`hm-promo__dot ${i === index ? "hm-promo__dot--on" : ""}`} aria-label={`${i + 1}번째 배너`} onClick={() => setIndex(i)} />
        ))}
        <button type="button" className="hm-promo__pause" aria-label={paused ? "자동 넘김 재생" : "자동 넘김 정지"} onClick={() => setPaused((p) => !p)}>
          {paused ? (
            <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden>
              <path d="M2 0.5v10l8.5-5z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="8.5" height="11" viewBox="0 0 8.5 11" aria-hidden>
              <rect x="0" y="0" width="3.2" height="11" rx="0.6" fill="currentColor" />
              <rect x="5.3" y="0" width="3.2" height="11" rx="0.6" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </section>
  );
}

function AccountCard({
  account,
  others,
  bank,
  onOpen,
  onSend,
  toast,
}: {
  account: Account;
  others: Account[];
  bank: AppInfo["bank"];
  onOpen: (id: string) => void;
  onSend: () => void;
  toast: (text: string) => void;
}) {
  const [showBalance, setShowBalance] = useState(readShowBalance);
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleBalance = () => {
    setShowBalance((v) => {
      writeShowBalance(!v);
      return !v;
    });
  };
  const copyNumber = () => {
    const done = () => toast("계좌번호가 복사되었어요");
    (navigator.clipboard?.writeText(account.number) ?? Promise.reject()).then(done, () => {
      copyWithSelection(account.number);
      done();
    });
  };

  return (
    <div className="hm-card hm-acct">
      <div className="hm-acct__main" role="button" tabIndex={0} onClick={() => onOpen(account.id)} onKeyDown={(e) => e.key === "Enter" && onOpen(account.id)}>
        <div className="hm-acct__row">
          <BankBadge bank={bank} size={21} />
          <span className="hm-acct__name">{account.nickname ?? account.productName}</span>
          <span className="hm-acct__tail">({accountTail(account.number)})</span>
          <button
            type="button"
            className="hm-acct__copy"
            aria-label="계좌번호 복사"
            onClick={(e) => {
              e.stopPropagation();
              copyNumber();
            }}
          >
            <CopyIcon />
          </button>
        </div>
        <div className={`hm-acct__balance ${showBalance ? "" : "hm-acct__balance--hidden"}`}>{showBalance ? formatWon(account.balance) : "잔액숨김"}</div>
        <button
          type="button"
          className="hm-btn hm-acct__send"
          onClick={(e) => {
            e.stopPropagation();
            onSend();
          }}
        >
          이체
        </button>
        <div className="hm-acct__reset">
          <span>대표계좌 재설정이 필요해요</span>
          <button
            type="button"
            className="hm-btn"
            onClick={(e) => {
              e.stopPropagation();
              toast(UNSUPPORTED);
            }}
          >
            재설정
          </button>
        </div>
      </div>
      {expanded && (
        <div className="hm-acct__more">
          {others.length === 0 ? (
            <p className="hm-acct__empty">대표계좌 외에 등록된 계좌가 없어요</p>
          ) : (
            others.map((a) => (
              <button key={a.id} type="button" className="hm-acct__other" onClick={() => onOpen(a.id)}>
                <BankBadge bank={bank} size={20} />
                <span className="hm-acct__name">{a.nickname ?? a.productName}</span>
                <span className="hm-acct__tail">({accountTail(a.number)})</span>
                <span className="hm-acct__otherbal">{showBalance ? formatWon(a.balance) : "잔액숨김"}</span>
              </button>
            ))
          )}
        </div>
      )}
      <div className="hm-acct__foot">
        <button type="button" className="hm-acct__setting" onClick={() => toast(UNSUPPORTED)}>
          <CogIcon />
          설정
        </button>
        <i className="hm-acct__sep" />
        <span className="hm-acct__ballabel">잔액</span>
        <button type="button" role="switch" aria-checked={showBalance} aria-label="잔액 표시" className={`hm-switch ${showBalance ? "hm-switch--on" : ""} ${showBalance && mounted ? "hm-switch--right" : ""}`} onClick={toggleBalance}>
          <span className="hm-switch__knob" />
        </button>
        <button type="button" className="hm-acct__expand" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? "접기" : "더보기"}
          <Art name={expanded ? "chevronUp" : "chevronDown"} size={16} stroke={1.9} />
        </button>
      </div>
    </div>
  );
}

function copyWithSelection(text: string) {
  const el = document.createElement("textarea");
  el.value = text;
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  document.execCommand("copy");
  el.remove();
}

function marketStamp(now: string) {
  const [date, time] = now.split(" ");
  return `${date.replaceAll("-", ".")} ${time < MARKET_CLOSE ? time : MARKET_CLOSE}`;
}

function MarketCard({ now, toast }: { now: string; toast: (text: string) => void }) {
  const [stamp, setStamp] = useState(() => marketStamp(now));
  const [spinning, setSpinning] = useState(false);
  useEffect(() => setStamp(marketStamp(now)), [now]);

  const refresh = () => {
    setSpinning(true);
    api
      .app()
      .then((a) => setStamp(marketStamp(a.now)))
      .catch(() => {})
      .finally(() => setTimeout(() => setSpinning(false), 500));
  };

  return (
    <section className="hm-card hm-market">
      <div className="hm-market__head">
        <h2 className="hm-market__title">오늘의 증시</h2>
        <span className="hm-market__stamp">{stamp}</span>
        <button type="button" className={`hm-market__refresh ${spinning ? "hm-market__refresh--spin" : ""}`} aria-label="새로고침" onClick={refresh}>
          <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden>
            <path d="M11 6.5A4.5 4.5 0 1 1 9.6 3.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M8.2 1.2h3.3v3.3z" fill="currentColor" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div className="hm-market__body">
        {MARKET.map((m) => (
          <div key={m.name} className="hm-market__index">
            <span className="hm-market__name">{m.name}</span>
            <span className={`hm-market__value ${m.up ? "hm-up" : "hm-down"}`}>{m.value}</span>
            <span className={`hm-market__change ${m.up ? "hm-up" : "hm-down"}`}>
              <svg width="10" height="8" viewBox="0 0 10 8" aria-hidden>
                <path d={m.up ? "M5 0 10 8H0z" : "M5 8 0 0h10z"} fill="currentColor" />
              </svg>
              {m.change}
            </span>
          </div>
        ))}
      </div>
      <button type="button" className="hm-market__invest" onClick={() => toast(UNSUPPORTED)}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
          <rect x="1" y="11" width="3.4" height="6" rx="0.6" fill="#f5a623" />
          <rect x="5.6" y="8.5" width="3.4" height="8.5" rx="0.6" fill="#f5a623" />
          <rect x="10.2" y="6" width="3.4" height="11" rx="0.6" fill="#f08a1c" />
          <path d="M2 8.5 7.5 4.5l3 1.8L16 2" fill="none" stroke="#e0533a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 1.6h3.4V5" fill="none" stroke="#e0533a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        실습증권 주식 투자하기
        <Art name="chevronRight" size={14} stroke={1.7} />
      </button>
    </section>
  );
}

const TAB_YELLOW = "#f7c625";

const TAB_ICONS: Record<string, ReactNode> = {
  product: (
    <>
      <rect x="3.2" y="6.8" width="18" height="15" rx="3.5" />
      <path d="M9.6 6.8V4.4a2.4 2.4 0 0 1 4.8 0v2.4" />
      <path d="m7.6 12.6 1.7 4.6 2.4-4.2 2.4 4.2 1.7-4.6M7 14.9h10.4" strokeWidth="1.8" />
    </>
  ),
  asset: (
    <>
      <path d="M9.26 4.62A8.6 8.6 0 1 0 20.28 15.64" />
      <path d="M12.2 12.7V4.1a8.6 8.6 0 0 1 8.6 8.6z" />
    </>
  ),
  wallet: (
    <>
      <path d="M8.5 3.6h8.2a2.3 2.3 0 0 1 2.3 2.3v.4" />
      <rect x="2.9" y="5.9" width="15.8" height="14.7" rx="3" />
      <rect x="16" y="12.4" width="6" height="3.6" rx="1.8" fill="#fff" />
    </>
  ),
  benefit: (
    <>
      <rect x="3.7" y="8.1" width="17" height="3.4" rx="1" />
      <path d="M5.4 11.5v8.3c0 .9.7 1.6 1.6 1.6h10.4c.9 0 1.6-.7 1.6-1.6v-8.3M12.2 8.1v13.3" />
      <path d="M7 8.1V6.4a2.6 2.6 0 0 1 5.2 0M12.2 6.4a2.6 2.6 0 0 1 5.2 0v1.7" />
    </>
  ),
  theme: (
    <>
      <path d="M4 13.3h15.9v5.4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill={TAB_YELLOW} stroke="none" />
      <rect x="4" y="5.9" width="15.9" height="15.8" rx="3" />
      <path d="M7 10.2h4M6.5 13.8h11M6.5 17.6h11" />
    </>
  ),
  stock: (
    <>
      <path d="M3 18.7 7.3 14.4l4.9 3.8 5.8-5.2h3v10.2H3z" fill={TAB_YELLOW} stroke="none" />
      <path d="M3 8.8v12.6a1.8 1.8 0 0 0 1.8 1.8h1.4" />
      <path d="M3 18.7 7.3 14.4l4.9 3.8 7.1-6.6" />
      <path d="M15.6 11.6h3.7v3.7" />
    </>
  ),
  estate: (
    <>
      <rect x="9.4" y="5.8" width="12.4" height="17.4" rx="2.2" />
      <path d="M13.3 10.9h6" />
      <path d="M2.8 22.8v-5.4l5.1-3.9 5.1 3.9v5.4H9.6v-3.2H6.2v3.2z" fill={TAB_YELLOW} />
    </>
  ),
};

function TabIcon({ name }: { name: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {TAB_ICONS[name]}
    </svg>
  );
}

function TabBar({ visit, ready, toast }: { visit: number; ready: boolean; toast: (text: string) => void }) {
  const [themeIdx, setThemeIdx] = useState(visit === 0 ? THEME_TABS.length - 1 : 0);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      setThemeIdx((i) => (i + 1) % THEME_TABS.length);
      setCycle((c) => c + 1);
    }, cycle === 0 && visit > 0 ? 750 : 3000);
    return () => clearTimeout(t);
  }, [cycle, visit, ready]);

  const fixed = [
    { label: "상품", icon: "product" },
    { label: "자산", icon: "asset" },
    { label: "지갑", icon: "wallet" },
    { label: "혜택", icon: "benefit" },
  ];
  const theme = THEME_TABS[themeIdx];
  return (
    <nav className="hm-tabbar">
      {fixed.map((t) => (
        <button key={t.label} type="button" className="hm-tab" onClick={() => toast(UNSUPPORTED)}>
          <TabIcon name={t.icon} />
          <span>{t.label}</span>
        </button>
      ))}
      <button type="button" className="hm-tab" onClick={() => toast(UNSUPPORTED)}>
        <span key={theme.label} className="hm-tab__swap">
          <TabIcon name={theme.icon} />
          <span>{theme.label}</span>
        </span>
      </button>
    </nav>
  );
}

function CopyIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <rect x="2.6" y="2.6" width="7.8" height="7.8" rx="0.8" />
      <path d="M8.4 0.6H1.4a.8.8 0 0 0-.8.8v7" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg className="hm-menu-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
      <path d="M4.2 5.5h15.6M4.2 12.3h15.6M4.2 19h15.6" />
    </svg>
  );
}

function CogIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" aria-hidden>
      <path d="M8 0.55L8.78 0.59L9.44 1.21L9.75 2.62L10.09 3.3L10.57 3.54L11.03 3.83L11.79 3.79L13.16 3.36L14.03 3.62L14.45 4.27L14.81 4.97L14.6 5.86L13.54 6.82L13.12 7.46L13.15 8L13.12 8.54L13.54 9.18L14.6 10.14L14.81 11.03L14.45 11.72L14.03 12.38L13.16 12.64L11.79 12.21L11.03 12.17L10.57 12.46L10.09 12.7L9.75 13.38L9.44 14.79L8.78 15.41L8 15.45L7.22 15.41L6.56 14.79L6.25 13.38L5.91 12.7L5.42 12.46L4.97 12.17L4.21 12.21L2.84 12.64L1.97 12.38L1.55 11.73L1.19 11.03L1.4 10.14L2.46 9.18L2.88 8.54L2.85 8L2.88 7.46L2.46 6.82L1.4 5.86L1.19 4.97L1.55 4.27L1.97 3.62L2.84 3.36L4.21 3.79L4.97 3.83L5.42 3.54L5.91 3.3L6.25 2.62L6.56 1.21L7.22 0.59Z" />
      <circle cx="8" cy="8" r="2.3" />
    </svg>
  );
}
