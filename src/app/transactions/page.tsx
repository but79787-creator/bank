import Link from "next/link";
import TopStatusBar from "@/components/TopStatusBar";
import TransactionRow from "@/components/TransactionRow";
import { getAccount, listTransactions } from "@/lib/store";
import { formatDateHeading, formatWon } from "@/lib/format";

export default function TransactionsPage() {
  const account = getAccount();
  const transactions = listTransactions();

  const groups = new Map<string, typeof transactions>();
  for (const tx of transactions) {
    const key = formatDateHeading(tx.createdAt);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(tx);
  }

  return (
    <div className="flex flex-col flex-1 bg-white">
      <TopStatusBar />

      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="text-xl">
          ‹
        </Link>
        <h1 className="font-semibold">거래내역조회</h1>
        <div className="flex items-center gap-3 text-lg">
          <span>🏠</span>
          <span>☰</span>
        </div>
      </header>

      <section className="px-4 pb-4 border-b border-gray-100">
        <div className="text-sm text-gray-500 mb-1">
          {account.bankName}
          {account.accountName}통장
        </div>
        <div className="font-mono text-sm mb-2">{account.accountNumber}</div>
        <div className="text-2xl font-bold mb-3">{formatWon(account.balance)}</div>
        <div className="flex gap-2 text-sm">
          <Link href="/transfer" className="flex-1 text-center rounded-full border py-2">
            이체
          </Link>
          <button className="flex-1 rounded-full border py-2">모으기</button>
          <button className="flex-1 rounded-full border py-2">ATM/창구출금</button>
        </div>
      </section>

      <main className="flex-1 overflow-y-auto">
        {[...groups.entries()].map(([date, items]) => (
          <div key={date}>
            <div className="px-4 py-2 text-sm font-semibold bg-gray-50">{date}</div>
            {items.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} />
            ))}
          </div>
        ))}
      </main>
    </div>
  );
}
