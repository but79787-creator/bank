import "./send/send-amount.css";

export type DigitKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "00";
export type KeyboardKey = DigitKey | "back";
export type QuickKey = "all" | 1_000_000 | 100_000 | 50_000 | 10_000;

const QUICK: { key: QuickKey; label: string }[] = [
  { key: "all", label: "전액" },
  { key: 1_000_000, label: "100만" },
  { key: 100_000, label: "10만" },
  { key: 50_000, label: "5만" },
  { key: 10_000, label: "1만" },
];

const KEYS: KeyboardKey[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"];

export default function DemoKeyboard({
  open,
  onKey,
  onQuick,
  onConfirm,
  confirmDisabled = false,
}: {
  open: boolean;
  onKey: (key: KeyboardKey) => void;
  onQuick: (key: QuickKey) => void;
  onConfirm: () => void;
  confirmDisabled?: boolean;
}) {
  return (
    <div className={`dk ${open ? "dk--open" : ""}`} aria-hidden={!open} inert={!open}>
      <div className="dk-chips">
        {QUICK.map((q) => (
          <button key={q.label} type="button" className="dk-chip" onClick={() => onQuick(q.key)}>
            {q.label}
          </button>
        ))}
      </div>
      <div className="dk-grid">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`dk-key ${k === "00" ? "dk-key--wide" : ""}`}
            aria-label={k === "back" ? "지우기" : k}
            onClick={() => onKey(k)}
          >
            {k === "back" ? (
              <svg width="18" height="17" viewBox="0 0 18 17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M16.4 8.5H1.9M8.3 2.1 1.9 8.5l6.4 6.4" />
              </svg>
            ) : (
              k
            )}
          </button>
        ))}
      </div>
      <button type="button" className="dk-ok" disabled={confirmDisabled} onClick={onConfirm}>
        확인
      </button>
    </div>
  );
}
