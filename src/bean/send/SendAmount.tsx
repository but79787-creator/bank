import { useState } from "react";
import { accountTail, formatAmount, formatWon } from "../bank";
import { Header, Screen } from "../common";
import type { AmountStepProps } from "./types";
import "./send-amount.css";

const MAX_DIGITS = 13;
type QuickKey = "all" | 10_000 | 50_000 | 100_000;
const QUICK: { key: QuickKey; label: string }[] = [
  { key: 10_000, label: "+1만" },
  { key: 50_000, label: "+5만" },
  { key: 100_000, label: "+10만" },
  { key: "all", label: "전액" },
];

type Key = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "00" | "back";
const KEYS: Key[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"];

export default function SendAmount({ account, draft, onCancel, onConfirm }: AmountStepProps) {
  const [digits, setDigits] = useState(draft.amount > 0 ? String(draft.amount) : "");
  const available = account.available;
  const amount = Number(digits || "0");
  const canConfirm = amount >= 1 && amount <= available;

  const press = (key: Key) => {
    if (key === "back") {
      setDigits((d) => d.slice(0, -1));
      return;
    }
    setDigits((d) => (d === "" && key.startsWith("0") ? d : (d + key).slice(0, MAX_DIGITS)));
  };

  // Chips add to whatever's already entered, unlike the sibling demo app's absolute-value chips; 전액 is the one exception.
  const quick = (key: QuickKey) => {
    const next = Math.min(key === "all" ? available : amount + key, available);
    setDigits(next <= 0 ? "" : String(next));
  };

  return (
    <Screen className="ba">
      <Header
        title={
          <>
            {draft.holderName} <span className="ba-caret">▾</span>
          </>
        }
        className="ba-header"
        right={
          <button type="button" className="ba-cancel" onClick={onCancel}>
            취소
          </button>
        }
      />
      <p className="ba-subtitle">
        {draft.bankShort} {draft.accountNumber}
      </p>

      <p className="ba-amount">{formatAmount(amount)}원</p>

      {/* Single-account app, so this chevron is decorative — nothing to switch to. */}
      <div className="ba-source">
        <span>
          {account.ownerName}의 통장({accountTail(account.number)}): {formatWon(account.balance)}
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M1 1.2 6 6.2l5-5" />
        </svg>
      </div>

      <div className="ba-chips">
        {QUICK.map((q) => (
          <button key={q.label} type="button" className="ba-chip" onClick={() => quick(q.key)}>
            {q.label}
          </button>
        ))}
      </div>

      {/* Plain, non-shuffled keypad: this step doesn't need the PIN step's shuffled ShuffledKeypad. */}
      <div className="ba-keypad">
        {KEYS.map((k) => (
          <button key={k} type="button" className="ba-key" aria-label={k === "back" ? "지우기" : k} onClick={() => press(k)}>
            {k === "back" ? (
              <svg width="23" height="17" viewBox="0 0 23 17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7.5 1h13.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H7.5L1 8.5 7.5 1Z" />
                <path d="m11.5 5.5 6 6M17.5 5.5l-6 6" />
              </svg>
            ) : (
              k
            )}
          </button>
        ))}
      </div>

      <button type="button" className="b-btn-primary ba-next" disabled={!canConfirm} onClick={() => onConfirm(amount)}>
        다음
      </button>
    </Screen>
  );
}
