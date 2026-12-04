"use client";

import Link from "next/link";
import { Transaction } from "@/lib/types";
import { formatDateTime, formatSignedWon, formatWon } from "@/lib/format";

export default function TransactionRow({ tx }: { tx: Transaction }) {
  return (
    <Link
      href={`/transactions/${tx.id}`}
      className="block px-4 py-3 border-b border-gray-100"
    >
      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
        <span>
          {formatDateTime(tx.createdAt)} | {tx.type}
        </span>
        {tx.canceled && <span className="text-red-500">취소</span>}
      </div>
      <div className="flex items-center justify-between">
        <span className="font-medium">{tx.counterpartyName}</span>
        <div className="text-right">
          <div
            className={tx.direction === "in" ? "text-blue-600 font-semibold" : "font-semibold"}
          >
            {formatSignedWon(tx.amount, tx.direction)}
          </div>
          <div className="text-xs text-gray-400">{formatWon(tx.balanceAfter)}</div>
        </div>
      </div>
    </Link>
  );
}
