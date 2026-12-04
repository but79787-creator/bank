export function formatWon(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

export function formatSignedWon(amount: number, direction: "in" | "out"): string {
  const sign = direction === "in" ? "+" : "-";
  return `${sign}${amount.toLocaleString("ko-KR")}원`;
}

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
}

export function formatDateHeading(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}`;
}

export function formatDayHeading(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/-/g, "");
  if (digits.length <= 4) return accountNumber;
  return `${digits.slice(0, 6)}-**-***${digits.slice(-3)}`;
}
