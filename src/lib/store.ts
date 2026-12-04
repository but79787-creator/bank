import { Account, Contact, Transaction } from "./types";

const account: Account & { overdraftLimit: number } = {
  id: "acc_1",
  bankName: "실습은행",
  accountName: "비상금",
  accountNumber: "123-456-789012",
  ownerName: "나",
  balance: -390_204,
  overdraftLimit: 500_000,
  pin: "1234",
};

const transactions: Transaction[] = [
  { id: "t15", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "친구1", amount: 1, balanceAfter: -390_206, createdAt: "2026-11-18T15:46:09.000Z" },
  { id: "t14", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "친구1", amount: 1, balanceAfter: -390_205, createdAt: "2026-11-18T15:45:52.000Z" },
  { id: "t13", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "친구1", amount: 1, balanceAfter: -390_204, createdAt: "2026-11-18T15:41:58.000Z" },
  { id: "t12", accountId: account.id, direction: "in", type: "자동입금", counterpartyName: "친구2", amount: 100_000, balanceAfter: -390_203, createdAt: "2026-11-18T14:53:34.000Z" },
  { id: "t11", accountId: account.id, direction: "in", type: "스마트입금", counterpartyName: "모임통장", amount: 8_000, balanceAfter: -490_203, createdAt: "2026-11-18T11:28:48.000Z" },
  { id: "t10", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "정기결제처", counterpartyBank: "참고은행", counterpartyAccountNumber: "12309876", amount: 50_000, balanceAfter: -498_203, createdAt: "2026-11-18T09:21:31.000Z" },
  { id: "t9", accountId: account.id, direction: "out", type: "체크카드", counterpartyName: "카카오_택시_0", amount: 7_900, balanceAfter: -448_203, createdAt: "2026-11-18T08:14:01.000Z" },
  { id: "t8", accountId: account.id, direction: "out", type: "체크카드", counterpartyName: "카카오_택시_선승인", amount: 7_800, balanceAfter: -448_103, createdAt: "2026-11-18T08:02:22.000Z", canceled: true },
  { id: "t7", accountId: account.id, direction: "in", type: "체크카드", counterpartyName: "카카오_택시_선승인", amount: 7_800, balanceAfter: -440_303, createdAt: "2026-11-18T08:02:18.000Z" },
  { id: "t6", accountId: account.id, direction: "out", type: "오픈뱅킹", counterpartyName: "토스페이", amount: 41_700, balanceAfter: -440_303, createdAt: "2026-11-18T00:55:35.000Z" },
  { id: "t5", accountId: account.id, direction: "in", type: "전자금융", counterpartyName: "친구3", amount: 100_000, balanceAfter: -398_603, createdAt: "2026-11-18T00:43:46.000Z" },
  { id: "t4", accountId: account.id, direction: "out", type: "체크카드", counterpartyName: "맛집식당", amount: 63_200, balanceAfter: -362_980, createdAt: "2026-11-16T20:48:36.000Z" },
  { id: "t3", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "친구4", amount: 50_000, balanceAfter: -299_780, createdAt: "2026-11-16T18:30:57.000Z" },
  { id: "t2", accountId: account.id, direction: "in", type: "전자금융", counterpartyName: "플랫폼정산금", amount: 250_000, balanceAfter: -249_780, createdAt: "2026-11-16T18:19:25.000Z" },
  { id: "t1", accountId: account.id, direction: "out", type: "스마트출금", counterpartyName: "정기결제처", counterpartyBank: "참고은행", counterpartyAccountNumber: "12309876", amount: 30_000, balanceAfter: -499_780, createdAt: "2026-11-16T17:57:51.000Z" },
];

const contacts: Contact[] = [
  { id: "c1", name: "친구1", bankName: "모의뱅크", accountNumber: "9000-11-1111111", colorClass: "bg-yellow-400" },
  { id: "c2", name: "정기결제처", bankName: "참고은행", accountNumber: "12309876", colorClass: "bg-rose-500" },
  { id: "c3", name: "친구4", bankName: "모의뱅크", accountNumber: "9000-22-2222222", colorClass: "bg-yellow-400" },
  { id: "c4", name: "친구5", bankName: "실습은행", accountNumber: "123-456-000001", colorClass: "bg-blue-500" },
];

export function getAccount() {
  return {
    id: account.id,
    bankName: account.bankName,
    accountName: account.accountName,
    accountNumber: account.accountNumber,
    ownerName: account.ownerName,
    balance: account.balance,
    overdraftLimit: account.overdraftLimit,
    availableAmount: account.overdraftLimit + account.balance,
  };
}

export function listTransactions(): Transaction[] {
  return [...transactions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getTransaction(id: string): Transaction | undefined {
  return transactions.find((t) => t.id === id);
}

export function listContacts(): Contact[] {
  return contacts;
}

export function findContactByAccountNumber(accountNumber: string): Contact | undefined {
  return contacts.find((c) => c.accountNumber.replace(/-/g, "") === accountNumber.replace(/-/g, ""));
}

// A real transfer must not let two concurrent requests both read the same
// balance, both pass the funds check, and both subtract (double-spend).
// This in-memory queue forces transfers to run one at a time; a real
// system would use a DB transaction + row lock instead.
let queue: Promise<unknown> = Promise.resolve();

function runExclusive<T>(fn: () => T): Promise<T> {
  const result = queue.then(fn);
  queue = result.catch(() => undefined);
  return result;
}

export class InsufficientFundsError extends Error {
  constructor() {
    super("출금 가능 금액이 부족합니다.");
    this.name = "InsufficientFundsError";
  }
}

export class InvalidPinError extends Error {
  constructor() {
    super("계좌 비밀번호가 올바르지 않습니다.");
    this.name = "InvalidPinError";
  }
}

export function transfer(input: {
  pin: string;
  toAccountNumber: string;
  toBankName: string;
  toName: string;
  amount: number;
  memo?: string;
}): Promise<Transaction> {
  return runExclusive(() => {
    if (input.pin !== account.pin) {
      throw new InvalidPinError();
    }
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new Error("송금액은 1원 이상이어야 합니다.");
    }
    const available = account.overdraftLimit + account.balance;
    if (available < input.amount) {
      throw new InsufficientFundsError();
    }

    account.balance -= input.amount;

    const tx: Transaction = {
      id: `t${Date.now()}`,
      accountId: account.id,
      direction: "out",
      type: "스마트출금",
      counterpartyName: input.toName,
      counterpartyBank: input.toBankName,
      counterpartyAccountNumber: input.toAccountNumber,
      amount: input.amount,
      balanceAfter: account.balance,
      memo: input.memo,
      createdAt: new Date().toISOString(),
    };
    transactions.push(tx);
    return tx;
  });
}
