import type {
  Account,
  AppInfo,
  Bank,
  DevState,
  Lookup,
  Recipient,
  RecipientTab,
  Transaction,
  TransferRequest,
  TransferResult,
  TxList,
} from "./types";

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(status: number, data: Record<string, unknown>) {
    super(typeof data.error === "string" ? data.error : "요청을 처리하지 못했습니다.");
    this.status = status;
    this.data = data;
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

const q = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) s.set(k, String(v));
  return s.toString();
};

export const api = {
  app: () => request<AppInfo>("GET", "/api/app"),
  banks: () => request<Bank[]>("GET", "/api/banks"),
  accounts: () => request<Account[]>("GET", "/api/accounts"),
  account: (id: string) => request<Account>("GET", `/api/accounts/${encodeURIComponent(id)}`),
  transactions: (accountId: string, opts: { months?: number; type?: "all" | "in" | "out"; order?: "desc" | "asc" } = {}) =>
    request<TxList>("GET", `/api/accounts/${encodeURIComponent(accountId)}/transactions?${q(opts)}`),
  transaction: (id: number | string) => request<{ transaction: Transaction; account: Account }>("GET", `/api/transactions/${id}`),
  saveMemo: (id: number, memo: string) => request<Transaction>("PATCH", `/api/transactions/${id}`, { memo }),
  recipients: (tab: RecipientTab) => request<Recipient[]>("GET", `/api/recipients?${q({ tab })}`),
  setFavorite: (bankCode: string, accountNumber: string, favorite: boolean) =>
    request<{ ok: true }>("PUT", "/api/favorites", { bankCode, accountNumber, favorite }),
  lookup: (bankCode: string, accountNumber: string) => request<Lookup>("GET", `/api/lookup?${q({ bank: bankCode, account: accountNumber })}`),
  transfer: (body: TransferRequest) => request<TransferResult>("POST", "/api/transfers", body),
};

export const devApi = {
  state: () => request<DevState>("GET", "/api/dev/state"),
  setClock: (start: string | "real" | null) => request<{ clock: string; now: string }>("PATCH", "/api/dev/clock", { start }),
  setUser: (body: { name?: string; grade?: string }) => request<{ name: string; grade: string }>("PATCH", "/api/dev/user", body),
  updateAccount: (
    id: string,
    body: Partial<{ balance: number; overdraftLimit: number; nickname: string; productName: string; ownerName: string; pin: string; resetPinFails: boolean }>
  ) => request<Account>("PATCH", `/api/dev/accounts/${encodeURIComponent(id)}`, body),
  addTransaction: (accountId: string, body: Partial<Transaction> & { adjustBalance?: boolean }) =>
    request<Transaction>("POST", `/api/dev/accounts/${encodeURIComponent(accountId)}/transactions`, body),
  updateTransaction: (id: number, body: Partial<Transaction>) => request<Transaction>("PATCH", `/api/dev/transactions/${id}`, body),
  deleteTransaction: (id: number) => request<void>("DELETE", `/api/dev/transactions/${id}`),
  addDirectory: (body: { bankCode: string; accountNumber: string; holderName: string }) =>
    request<{ ok: true }>("POST", "/api/dev/directory", body),
  reset: () => request<{ ok: true }>("POST", "/api/dev/reset"),
};
