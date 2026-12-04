import { useCallback, useState } from "react";

function shuffle(): string[] {
  const d = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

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
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19.75 13.7A7.9 7.9 0 1 1 16.2 5.5" />
              <path d="M16.9 2.3 18 6.7l-4.4 2" />
            </svg>
          </button>
        ) : k === "back" ? (
          <button key="back" type="button" className="skp__key skp__key--fn" aria-label="지우기" onClick={onBackspace}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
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
