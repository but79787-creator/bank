export type Transaction = {
  id: string;
  accountId: string;
  direction: "in" | "out";
  type: string;
  counterpartyName: string;
  counterpartyBank?: string;
  counterpartyAccountNumber?: string;
  amount: number;
  balanceAfter: number;
  memo?: string;
  createdAt: string;
  canceled?: boolean;
};

export type Account = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ownerName: string;
  balance: number;
  pin: string;
};

export type Contact = {
  id: string;
  name: string;
  bankName: string;
  accountNumber: string;
  colorClass: string;
};
