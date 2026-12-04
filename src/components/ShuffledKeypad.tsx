import { useCallback, useState } from "react";

function shuffle(): string[] {
  const d = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/**
 * Secure number pad whose digit positions are re-shuffled every time it is
 * shown (and on demand), so taps can't be inferred from screen position.
 * Layout: 3x3 digits, then [reshuffle][last digit][backspace].
 */
export default function ShuffledKeypad({
  onDigit,
  onBackspace,
  className = "",
}: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
  className?: string;
}) {
  const [digits, setDigits] = useState(shuffle);
  const reshuffle = useCallback(() => setDigits(shuffle()), []);
  const keys = [...digits.slice(0, 9), "shuffle", digits[9], "back"];
  return (
    <div className={`skp ${className}`}>
      {keys.map((k, i) =>
        k === "shuffle" ? (
          <button key="shuffle" type="button" className="skp__key skp__key--fn" aria-label="재배열" onClick={reshuffle}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v4.5h-4.5" />
            </svg>
          </button>
        ) : k === "back" ? (
          <button key="back" type="button" className="skp__key skp__key--fn" aria-label="지우기" onClick={onBackspace}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </button>
        ) : (
          <button key={`${i}-${k}`} type="button" className="skp__key" onClick={() => onDigit(k)}>
            {k}
          </button>
        )
      )}
    </div>
  );
}
