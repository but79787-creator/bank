export type Bank = {
  code: string;
  name: string;
  short: string;
  color: string;
  textColor: string;
  mark: string;
};

export type AppInfo = {
  app: string;
  bank: Bank;
  user: { name: string; grade: string };
  now: string;
  clock: string;
};

export type Account = {
  id: string;
  bankCode: string;
  bankName: string;
  bankShort: string;
  productName: string;
  nickname: string | null;
  number: string;
  ownerName: string;
  balance: number;
  overdraftLimit: number;
  available: number;
};

export type TxStatus = "normal" | "cancel" | "canceled";

export type Transaction = {
  id: number;
  accountId: string;
  /** KST, "YYYY-MM-DD HH:MM:SS" */
  occurredAt: string;
  kind: string;
  title: string;
  direction: "in" | "out";
  amount: number;
  balanceAfter: number;
  status: TxStatus;
  bankCode: string | null;
  bankName: string | null;
  bankShort: string | null;
  accountNumber: string | null;
  holderName: string | null;
  recipientDisplay: string | null;
  myDisplay: string | null;
  memo: string | null;
  fee: number;
};

export type TxList = { from: string; to: string; items: Transaction[] };

export type Recipient = {
  bankCode: string;
  bankName: string;
  bankShort: string;
  accountNumber: string;
  holderName: string;
  favorite: boolean;
  mine?: boolean;
  lastAt?: string;
  count?: number;
};

export type RecipientTab = "recent" | "frequent" | "fast" | "mine";

export type Lookup = {
  bankCode: string;
  bankName: string;
  bankShort: string;
  accountNumber: string;
  holderName: string;
};

export type TransferRequest = {
  fromAccountId: string;
  bankCode: string;
  accountNumber: string;
  amount: number;
  recipientDisplay?: string;
  myDisplay?: string;
  memo?: string;
  pin: string;
};

export type TransferResult = { transaction: Transaction; account: Account };

export type DevState = {
  clock: string;
  now: string;
  user: { name: string; grade: string };
  accounts: (Account & { pinFailCount: number })[];
  directory: { bankCode: string; accountNumber: string; holderName: string }[];
};
