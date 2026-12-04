import Link from "next/link";
import TopStatusBar from "@/components/TopStatusBar";
import BottomNav from "@/components/BottomNav";
import { getAccount } from "@/lib/store";
import { formatWon } from "@/lib/format";

export default function Home() {
  const account = getAccount();

  return (
    <div className="flex flex-col flex-1 bg-gray-50">
      <TopStatusBar />

      <header className="flex items-center justify-between px-4 py-3 bg-white">
        <div className="flex items-center gap-1 font-semibold">
          <span className="w-6 h-6 rounded-full bg-brand-yellow flex items-center justify-center text-xs">
            P
          </span>
          <span>패밀리 {account.ownerName}님</span>
          <span className="text-gray-400">›</span>
        </div>
        <div className="flex items-center gap-3 text-lg">
          <span>🔔</span>
          <span>🔍</span>
          <span>☰</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <section className="bg-white px-4 py-4 mb-2">
          <div className="rounded-xl bg-brand-yellow/90 text-black p-4 text-sm">
            실습은행 적금, 지금 가입하면 우대금리 혜택
          </div>
        </section>

        <section className="bg-white px-4 py-3 mb-2">
          <Link href="/transactions" className="flex items-center justify-between font-semibold">
            내 계좌 전체보기
            <span className="text-gray-400">›</span>
          </Link>
        </section>

        <section className="bg-white px-4 py-4 mb-2">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <span className="w-5 h-5 rounded-full bg-brand-yellow inline-block" />
              {account.accountName} ({account.accountNumber.slice(-4)})
            </div>
            <Link
              href="/transfer"
              className="rounded-full bg-brand-yellow px-4 py-1.5 text-sm font-semibold"
            >
              이체
            </Link>
          </div>
          <div className="text-2xl font-bold mb-1">{formatWon(account.balance)}</div>
          <div className="text-sm text-gray-500 mb-3">
            대표계좌 재설정이 필요해요
          </div>
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>⚙️ 설정</span>
            <span>잔액 ⚪</span>
            <span>더보기 ⌄</span>
          </div>
        </section>

        <section className="bg-white px-4 py-4 mb-2">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
            <span>오늘의 증시</span>
          </div>
          <div className="flex justify-between">
            <div>
              <div className="text-xs text-gray-500">코스피</div>
              <div className="font-semibold text-red-500">5,067.44 ▲1.99%</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">코스닥</div>
              <div className="font-semibold text-red-500">662.81 ▲1.96%</div>
            </div>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
