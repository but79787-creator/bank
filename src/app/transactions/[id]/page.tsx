import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import TopStatusBar from "@/components/TopStatusBar";
import { getAccount, getTransaction } from "@/lib/store";
import { formatFullDateTime, formatSignedWon, formatWon } from "@/lib/format";

export default function TransactionDetailPage({
  params,
}: PageProps<"/transactions/[id]">) {
  return (
    <div className="flex flex-col flex-1 bg-white">
      <TopStatusBar />
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="font-semibold">거래내역상세</h1>
        <Link href="/transactions" className="text-xl">
          ✕
        </Link>
      </header>
      <Suspense fallback={<div className="flex-1" />}>
        <TransactionDetailBody params={params} />
      </Suspense>
    </div>
  );
}

async function TransactionDetailBody({
  params,
}: Pick<PageProps<"/transactions/[id]">, "params">) {
  const { id } = await params;
  const tx = getTransaction(id);
  if (!tx) notFound();
  const account = getAccount();

  const rows: { label: string; value: string }[] = [
    { label: "거래일시", value: formatFullDateTime(tx.createdAt) },
    { label: "출금계좌", value: `${account.bankName} ${account.accountNumber}` },
    { label: "거래유형", value: tx.type },
  ];
  if (tx.counterpartyAccountNumber) {
    rows.push({
      label: "받는계좌",
      value: `${tx.counterpartyBank ?? ""} ${tx.counterpartyAccountNumber}`,
    });
  }

  return (
    <main className="flex-1 px-4 py-2">
      <div className="mb-4">
        <div className="text-lg font-semibold">{tx.counterpartyName}</div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-2xl font-bold">{formatSignedWon(tx.amount, tx.direction)}</span>
        </div>
        <div className="text-sm text-gray-400">거래후 잔액 {formatWon(tx.balanceAfter)}</div>
      </div>

      <div className="divide-y divide-gray-100 border-t border-gray-100">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">{row.label}</span>
            <span className="font-medium">{row.value}</span>
          </div>
        ))}
      </div>

      {tx.memo && (
        <div className="mt-4">
          <div className="text-sm text-gray-500 mb-1">메모</div>
          <div className="text-sm border-b border-gray-200 pb-2">{tx.memo}</div>
        </div>
      )}
    </main>
  );
}
