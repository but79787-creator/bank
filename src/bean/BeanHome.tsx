import { useEffect, useRef, useState } from "react";
import { useNavigationType } from "react-router-dom";
import { api } from "../api/client";
import type { Account, AppInfo } from "../api/types";
import { Art, BankBadge, Screen } from "./common";
import { formatWon } from "./bank";
import { useLoadingWhile } from "./loading";
import { useNav } from "./nav";
import { useDataVersion } from "./notify";
import "./bean-home.css";

type HomeData = { app: AppInfo; accounts: Account[] };

const TIPS = ["AI가 분석한 내 소비 습관은?", "이웃과 함께 통장 만들기", "이번 달 모임 정산, 깔끔하게"];

const CAROUSEL = [
  { key: "group", label: "모임통장", icon: "tilePouch" as const },
  { key: "ai", label: "AI목표적금", icon: "sparkle" as const, badge: "NEW" },
  { key: "card", label: "스마트체크카드", icon: "tileCard" as const },
  { key: "loan", label: "신용대출비교", icon: "tileCoin" as const },
];

const CHECKLIST = [
  { key: "launch", label: "안심통장 출시 이벤트 참여하기", icon: <GaugeIcon /> },
  { key: "gov", label: "정부지원금 찾기", icon: <BankIcon /> },
  { key: "parcel", label: "택배 예약하기", icon: <TruckIcon /> },
  { key: "id", label: "모바일 신분증 이용하기", icon: <IdIcon /> },
];

const SKELETON_MIN_MS = 550;
const TIP_MS = 3200;

let visits = 0;
let adDismissed = false;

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

export default function BeanHome() {
  const { go } = useNav();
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

  const [adClosed, setAdClosed] = useState(adDismissed);
  const [tipIdx, setTipIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTipIdx((i) => (i + 1) % TIPS.length), TIP_MS);
    return () => clearInterval(t);
  }, []);

  const account = data?.accounts[0];

  return (
    <>
      <Screen className="bh">
        <div className="bh-top">
          <div className="bh-tip" aria-live="polite">
            <Art name="sparkle" size={13} className="bh-tip__icon" />
            <span key={tipIdx} className="bh-tip__text">
              {TIPS[tipIdx]}
            </span>
          </div>
          <button type="button" className="bh-bell" aria-label="알림">
            <Art name="bell" size={25} stroke={1.6} />
            <i className="bh-bell__dot" />
          </button>
        </div>

        {!adClosed && (
          <AdCard
            onClose={() => {
              adDismissed = true;
              setAdClosed(true);
            }}
          />
        )}

        {account && data ? (
          <SettleCard account={account} bank={data.app.bank} onOpen={() => go(`/account/${account.id}`)} onSend={() => go("/send")} />
        ) : (
          <div className="bh-skel bh-skel--settle" />
        )}

        <div className="bh-card bh-fx">
          <div className="bh-fx__main">
            <span className="bh-fx__icon">
              <Art name="tileCoin" size={30} />
            </span>
            <div>
              <p className="bh-fx__title">수수료 없이 외화 모으기</p>
              <p className="bh-fx__sub">외화통장 시작하기</p>
            </div>
          </div>
          <div className="bh-fx__links">
            <button type="button" className="bh-fx__link">
              <Art name="listView" size={16} stroke={1.7} />
              전체 계좌 보기
            </button>
            <i className="bh-fx__sep" />
            <button type="button" className="bh-fx__link">
              <Art name="plusCircle" size={16} stroke={1.7} />
              상품 추가
            </button>
          </div>
        </div>

        <div className="bh-card bh-cardsec">
          <button type="button" className="bh-cardsec__head">
            카드
            <Art name="chevronRight" size={18} stroke={2} />
          </button>
          <div className="bh-cardsec__row">
            <span className="bh-cardsec__icon">
              <CardQIcon />
            </span>
            <span className="bh-cardsec__label">보유 카드가 없어요</span>
            <button type="button" className="bh-pill">
              발급하기
            </button>
          </div>
        </div>

        <div className="bh-card bh-credit">
          <span className="bh-credit__icon">
            <GaugeIcon tone="purple" />
          </span>
          <span className="bh-credit__label">내 신용점수</span>
          <button type="button" className="bh-pill bh-pill--accent">
            <Art name="checkCircle" size={15} />
            확인하기
          </button>
        </div>

        <button type="button" className="bh-card bh-allbtn">
          전체 상품 보기
        </button>

        <Carousel onOpenAccount={() => account && go(`/account/${account.id}`)} />

        <div className="bh-card bh-checklist">
          {CHECKLIST.map((it) => (
            <button key={it.key} type="button" className="bh-checklist__row">
              <span className="bh-checklist__icon">{it.icon}</span>
              {it.label}
            </button>
          ))}
        </div>

        <div className="bh-card bh-ad2">
          <div className="bh-ad2__body">
            <p className="bh-ad2__title">마음을 전하는 선물</p>
            <p className="bh-ad2__sub">소중한 분께 작은 선물을 보내보세요</p>
          </div>
          <PlantIcon />
          <span className="bh-ad2__info" aria-hidden>
            i
          </span>
        </div>

        <div className="bh-tail" />
      </Screen>
      <TabBar />
    </>
  );
}

function AdCard({ onClose }: { onClose: () => void }) {
  return (
    <div className="bh-card bh-ad">
      <button type="button" className="bh-ad__close" aria-label="광고 닫기" onClick={onClose}>
        <Art name="close" size={15} stroke={1.5} />
      </button>
      <div className="bh-ad__badge">
        <ShieldIcon />
      </div>
      <p className="bh-ad__title">
        아직 확인 못한 보장이
        <br />
        있어요
      </p>
      <p className="bh-ad__sub">잠들어 있는 보장, 지금 점검해보세요</p>
      <button type="button" className="bh-ad__cta">
        확인하기
      </button>
      <div className="bh-ad__foot">
        <span className="bh-ad__legal">콩뱅크 제휴 광고</span>
        <span className="bh-ad__tag">AD</span>
      </div>
    </div>
  );
}

function SettleCard({
  account,
  bank,
  onOpen,
  onSend,
}: {
  account: Account;
  bank: AppInfo["bank"];
  onOpen: () => void;
  onSend: () => void;
}) {
  return (
    <div className="bh-card bh-settle" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()}>
      <BankBadge bank={bank} size={34} />
      <div className="bh-settle__info">
        <div className="bh-settle__balance">{formatWon(account.balance)}</div>
        <div className="bh-settle__name">
          {account.ownerName}의 통장
          <span className="bh-settle__tag">한도계좌</span>
        </div>
      </div>
      <button
        type="button"
        className="bh-settle__send"
        onClick={(e) => {
          e.stopPropagation();
          onSend();
        }}
      >
        이체
      </button>
    </div>
  );
}

function Carousel({ onOpenAccount }: { onOpenAccount: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dot, setDot] = useState(0);
  const onScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const ratio = max > 0 ? el.scrollLeft / max : 0;
    setDot(Math.min(2, Math.round(ratio * 2)));
  };
  return (
    <section className="bh-carousel">
      <div className="bh-carousel__track" ref={trackRef} onScroll={onScroll}>
        {CAROUSEL.map((it) => (
          <button key={it.key} type="button" className="bh-carousel__item" onClick={it.key === "group" ? onOpenAccount : undefined}>
            <span className="bh-carousel__icon">
              <Art name={it.icon} size={34} />
              {it.badge && <i className="bh-carousel__badge">{it.badge}</i>}
            </span>
            <span className="bh-carousel__label">{it.label}</span>
          </button>
        ))}
        <i className="bh-carousel__pad" />
      </div>
      <div className="bh-carousel__dots">
        {[0, 1, 2].map((i) => (
          <i key={i} className={`bh-dot ${i === dot ? "bh-dot--on" : ""}`} />
        ))}
      </div>
    </section>
  );
}

function TabBar() {
  const tabs = [
    { key: "home", label: "홈", icon: <Art name="home" size={23} stroke={1.6} />, on: true },
    { key: "benefit", label: "혜택", icon: <GiftIcon />, dot: true },
    { key: "ai", label: "AI", icon: <Art name="sparkle" size={20} />, dot: true },
    { key: "invest", label: "투자", icon: <ChartIcon />, dot: true },
    { key: "all", label: "전체", icon: <Art name="menu" size={21} stroke={1.6} />, dot: true },
  ];
  return (
    <nav className="bh-tabbar">
      {tabs.map((t) => (
        <button key={t.key} type="button" className={`bh-tab ${t.on ? "bh-tab--on" : ""}`}>
          <span className="bh-tab__icon">
            {t.icon}
            {t.dot && <i className="bh-tab__dot" />}
          </span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

function ShieldIcon() {
  return (
    <svg width="34" height="38" viewBox="0 0 34 38" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden>
      <path d="M17 2 31 7v9.5C31 27 25 32.5 17 36 9 32.5 3 27 3 16.5V7z" />
      <path d="M10.5 18.5 15 23l8.5-9.5" strokeLinecap="round" />
    </svg>
  );
}
function GaugeIcon({ tone = "green" }: { tone?: "green" | "purple" }) {
  const color = tone === "purple" ? "#7a5cf0" : "#1fae63";
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill={color} opacity="0.14" />
      <path d="M6 16.5A7.5 7.5 0 0 1 20 16.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M13 16 17 11" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function BankIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill="#2f6fe0" opacity="0.14" />
      <path
        d="M13 6.5 20 10.5H6zM7 12v7M11 12v7M15 12v7M19 12v7M5.5 20.5h15"
        stroke="#2f6fe0"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function TruckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill="#e88a2e" opacity="0.14" />
      <path
        d="M5 9h9v8H5zM14 12h4l3 3v2h-7z"
        stroke="#e07a1a"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="19" r="1.8" fill="#e07a1a" />
      <circle cx="18.5" cy="19" r="1.8" fill="#e07a1a" />
    </svg>
  );
}
function IdIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <circle cx="13" cy="13" r="11.5" fill="#2f6fe0" opacity="0.14" />
      <rect x="5" y="7.5" width="16" height="11" rx="2" stroke="#2f6fe0" strokeWidth="1.6" />
      <circle cx="10" cy="12.5" r="1.7" stroke="#2f6fe0" strokeWidth="1.4" />
      <path d="M7.5 16.3c0-1.3 1-2 2.5-2s2.5.7 2.5 2M14.5 11h4M14.5 14h4" stroke="#2f6fe0" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function CardQIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <rect x="3" y="6" width="20" height="14" rx="2.4" fill="#bcc3e0" />
      <text x="13" y="17.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily="inherit">
        ?
      </text>
    </svg>
  );
}
function GiftIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="9" width="16" height="10" rx="1.4" />
      <path d="M3 13h16M11 9v10" />
      <path d="M11 9C9 9 7.3 7.8 7.3 6.1 7.3 4.9 8.2 4 9.3 4 10.8 4 11 6.6 11 9ZM11 9c2 0 3.7-1.2 3.7-2.9C14.7 4.9 13.8 4 12.7 4 11.2 4 11 6.6 11 9Z" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 19V9M9.3 19V4.5M15.6 19v-7M19 19v-4" />
    </svg>
  );
}
function PlantIcon() {
  return (
    <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden>
      <rect x="13" y="26" width="16" height="12" rx="1.6" fill="#2f3b2e" />
      <path
        d="M21 27c-1-9-1-16 0-21M21 20c-4-2-6.5-6-6-10 4 0 7 3 7 8M21 17c4-1.5 6.5-5 6-9-4 .3-6.5 3.3-6 9Z"
        stroke="#3f8a4c"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
