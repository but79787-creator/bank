import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Account, Transaction } from "../api/types";
import { Art, Header, IconButton, Screen } from "./common";
import { formatAccountNumber, formatWon, fmtTime } from "./bank";
import { useLoadingWhile } from "./loading";
import { useNav } from "./nav";
import { useDataVersion } from "./notify";
import "./bean-account.css";

// The reference app groups by calendar day, not by month like the demo app's history screen.
function groupByDate(items: Transaction[]) {
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const tx of items) {
    const date = tx.occurredAt.slice(5, 10).replace("-", ".");
    const last = groups[groups.length - 1];
    if (last?.date === date) last.items.push(tx);
    else groups.push({ date, items: [tx] });
  }
  return groups;
}

export default function BeanAccount() {
  const { accountId = "" } = useParams();
  const { go } = useNav();
  const version = useDataVersion();
  const [account, setAccount] = useState<Account | null>(null);
  const [items, setItems] = useState<Transaction[] | null>(null);

  useLoadingWhile(!account || !items);

  useEffect(() => {
    let alive = true;
    api
      .account(accountId)
      .then((a) => alive && setAccount(a))
      .catch(() => {});
    api
      .transactions(accountId, { months: 3 })
      .then((l) => alive && setItems(l.items))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [accountId, version]);

  const copyNumber = () => {
    if (!account) return;
    navigator.clipboard?.writeText(formatAccountNumber(account.bankCode, account.number)).catch(() => {});
  };

  if (!account) return <Screen className="bacct">{null}</Screen>;

  const groups = groupByDate(items ?? []);

  return (
    <Screen className="bacct">
      <Header title={`${account.ownerName}의 통장`} right={<IconButton name="gear" label="계좌 관리" />} />
      <div className="bacct-scroll">
        <div className="bacct-top">
          <button type="button" className="bacct-num" onClick={copyNumber}>
            {formatAccountNumber(account.bankCode, account.number)}
            <Art name="copy" size={16} className="bacct-num__icon" />
          </button>
          <p className="bacct-balance">{formatWon(account.balance)}</p>
        </div>

        <div className="bacct-filter">
          <Art name="searchWide" size={20} stroke={1.6} className="bacct-filter__icon" />
          <span className="bacct-filter__text">
            3개월 · 전체 · 최신순
            <Art name="chevronDown" size={18} className="bacct-filter__chev" />
          </span>
        </div>

        <div className="bacct-promo">
          <span className="bacct-promo__icon">
            <Art name="mail" size={17} />
          </span>
          <span className="bacct-promo__lines">
            <span className="bacct-promo__sub">통장 친구를 초대하고</span>
            <span className="bacct-promo__title">축하 콩 2만원 받아보세요!</span>
          </span>
        </div>

        {groups.map((g) => (
          <section key={g.date} className="bacct-day">
            <h2 className="bacct-day__head">{g.date}</h2>
            {g.items.map((tx) => (
              <button key={tx.id} type="button" className="bacct-row" onClick={() => go(`/tx/${tx.id}`)}>
                <span className="bacct-row__title">{tx.title}</span>
                <span className="bacct-row__time">{fmtTime(tx.occurredAt)}</span>
                <span className={`bacct-row__amount ${tx.direction === "in" ? "bacct-row__amount--in" : ""}`}>
                  {tx.direction === "out" ? "-" : ""}
                  {formatWon(tx.amount)}
                </span>
                <span className="bacct-row__balance">{formatWon(tx.balanceAfter)}</span>
              </button>
            ))}
          </section>
        ))}
        {items && items.length === 0 && <p className="bacct-empty">거래내역이 없습니다.</p>}
      </div>

      <div className="bacct-foot">
        <button type="button" className="bacct-foot__btn bacct-foot__btn--dark">
          가져오기
        </button>
        <button type="button" className="bacct-foot__btn bacct-foot__btn--yellow" onClick={() => go("/send")}>
          이체하기
        </button>
      </div>
    </Screen>
  );
}
