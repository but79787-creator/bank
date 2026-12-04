"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TopStatusBar from "@/components/TopStatusBar";
import PinPad from "@/components/PinPad";
import { Contact, Transaction } from "@/lib/types";
import { formatFullDateTime, formatWon } from "@/lib/format";

type Step = "recipient" | "amount" | "success";

export default function TransferPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("recipient");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [accountNumber, setAccountNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amount, setAmount] = useState("");
  const [recipientDisplay, setRecipientDisplay] = useState("");
  const [myDisplay, setMyDisplay] = useState("나");
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string>();
  const [result, setResult] = useState<Transaction | null>(null);

  useEffect(() => {
    fetch("/api/contacts")
      .then((r) => r.json())
      .then(setContacts);
  }, []);

  function pickContact(c: Contact) {
    setAccountNumber(c.accountNumber);
    setBankName(c.bankName);
    setRecipientName(c.name);
    setRecipientDisplay(c.name);
    setStep("amount");
  }

  async function submitPin(pin: string) {
    setPinError(undefined);
    const res = await fetch("/api/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin,
        toAccountNumber: accountNumber,
        toBankName: bankName,
        toName: recipientDisplay || recipientName,
        amount: Number(amount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPinError(data.error ?? "송금에 실패했습니다.");
      return;
    }
    setShowPin(false);
    setResult(data);
    setStep("success");
  }

  if (step === "success" && result) {
    return (
      <div className="flex flex-col flex-1 bg-white">
        <TopStatusBar />
        <header className="flex items-center justify-between px-4 py-3">
          <h1 className="font-semibold">이체확인증 [거래참고용]</h1>
          <button onClick={() => router.push("/transactions")} className="text-xl">
            ✕
          </button>
        </header>
        <main className="flex-1 px-4 py-2 text-sm">
          {[
            ["이체일시", formatFullDateTime(result.createdAt)],
            ["받는 분", result.counterpartyName],
            ["받는 계좌", `${result.counterpartyBank ?? ""} ${result.counterpartyAccountNumber ?? ""}`],
            ["이체금액", formatWon(result.amount)],
            ["수수료", "0원"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-3 border-b border-gray-100">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium">{value}</span>
            </div>
          ))}
          <p className="text-xs text-gray-400 mt-4">
            위의 내용이 정상적으로 거래되었음을 확인합니다. 본 확인증은 거래 참고용으로만
            사용될 수 있습니다.
          </p>
        </main>
        <div className="p-4">
          <button
            onClick={() => router.push("/transactions")}
            className="w-full bg-brand-yellow rounded-xl py-3 font-semibold"
          >
            확인
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 bg-white relative">
      <TopStatusBar />
      <header className="flex items-center justify-between px-4 py-3">
        <button onClick={() => router.back()} className="text-xl">
          ‹
        </button>
        <h1 className="font-semibold">이체</h1>
        <button onClick={() => router.push("/")} className="text-xl">
          🏠
        </button>
      </header>

      {step === "recipient" && (
        <main className="flex-1 px-4 py-2">
          <p className="font-semibold mb-2">누구에게 보낼까요?</p>
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="계좌번호"
            className="w-full border-b border-gray-300 py-2 mb-6 outline-none"
          />

          <p className="text-sm text-gray-500 mb-2">최근</p>
          <ul>
            {contacts.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => pickContact(c)}
                  className="w-full flex items-center gap-3 py-3 text-left"
                >
                  <span className={`w-9 h-9 rounded-full ${c.colorClass} text-white flex items-center justify-center text-xs font-bold`}>
                    {c.name[0]}
                  </span>
                  <span>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-gray-400">
                      {c.bankName} {c.accountNumber}
                    </div>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </main>
      )}

      {step === "amount" && (
        <main className="flex-1 px-4 py-2">
          <div className="text-sm text-gray-500 mb-1">출금계좌 | 실습은행 123-456-789012</div>
          <div className="font-semibold mb-1">{recipientName}님</div>
          <div className="text-xs text-gray-400 mb-6">
            {bankName} {accountNumber}
          </div>

          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="0"
            inputMode="numeric"
            className="w-full text-center text-3xl font-bold border-b border-gray-300 py-3 mb-8 outline-none"
          />

          <label className="block text-sm text-gray-500 mb-1">받는 분 통장 표시</label>
          <input
            value={recipientDisplay}
            onChange={(e) => setRecipientDisplay(e.target.value)}
            maxLength={20}
            className="w-full border-b border-gray-200 py-2 mb-4 outline-none"
          />
          <label className="block text-sm text-gray-500 mb-1">내 통장 표시</label>
          <input
            value={myDisplay}
            onChange={(e) => setMyDisplay(e.target.value)}
            maxLength={20}
            className="w-full border-b border-gray-200 py-2 mb-8 outline-none"
          />

          <button
            disabled={!amount || Number(amount) <= 0}
            onClick={() => setShowPin(true)}
            className="w-full bg-brand-yellow rounded-xl py-3 font-semibold disabled:opacity-40"
          >
            다음
          </button>
        </main>
      )}

      {showPin && (
        <PinPad
          error={pinError}
          onClose={() => setShowPin(false)}
          onComplete={submitPin}
        />
      )}
    </div>
  );
}
