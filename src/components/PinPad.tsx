"use client";

import { useMemo, useState } from "react";

function shuffledDigits(): string[] {
  const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits;
}

export default function PinPad({
  length = 4,
  error,
  onComplete,
  onClose,
}: {
  length?: number;
  error?: string;
  onComplete: (pin: string) => void;
  onClose: () => void;
}) {
  const [entered, setEntered] = useState("");
  const [layout, setLayout] = useState(() => shuffledDigits());

  const grid = useMemo(() => {
    const rows: string[][] = [];
    for (let i = 0; i < 9; i += 3) rows.push(layout.slice(i, i + 3));
    return rows;
  }, [layout]);
  const lastDigit = layout[9];

  function press(digit: string) {
    if (entered.length >= length) return;
    const next = entered + digit;
    setEntered(next);
    if (next.length === length) {
      onComplete(next);
      setEntered("");
      setLayout(shuffledDigits());
    }
  }

  function backspace() {
    setEntered((s) => s.slice(0, -1));
  }

  function reshuffle() {
    setLayout(shuffledDigits());
  }

  return (
    <div className="absolute inset-0 bg-black/40 flex items-end z-20">
      <div className="w-full bg-white rounded-t-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">계좌비밀번호</h2>
          <button onClick={onClose} className="text-xl">
            ✕
          </button>
        </div>

        <div className="flex justify-center gap-3 mb-2">
          {Array.from({ length }).map((_, i) => (
            <span
              key={i}
              className={`w-3 h-3 rounded-full ${
                i < entered.length ? "bg-gray-800" : "bg-gray-200"
              }`}
            />
          ))}
        </div>

        <p className="text-center text-sm text-gray-500 mb-3">
          {error ?? `계좌비밀번호 ${length}자리를 입력해주세요`}
        </p>

        <div className="grid grid-cols-3 gap-3">
          {grid.map((row, ri) =>
            row.map((d, ci) => (
              <button
                key={`${ri}-${ci}`}
                onClick={() => press(d)}
                className="h-14 rounded-xl bg-gray-50 text-xl font-medium"
              >
                {d}
              </button>
            ))
          )}
          <button onClick={reshuffle} className="h-14 rounded-xl bg-gray-50 text-xl">
            ↻
          </button>
          <button onClick={() => press(lastDigit)} className="h-14 rounded-xl bg-gray-50 text-xl font-medium">
            {lastDigit}
          </button>
          <button onClick={backspace} className="h-14 rounded-xl bg-gray-50 text-xl">
            ←
          </button>
        </div>
      </div>
    </div>
  );
}
