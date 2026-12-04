export const digitsOnly = (s: string) => s.replace(/\D/g, "");
export function formatAmount(n: number): string {
  return n.toLocaleString("ko-KR");
}
export function formatWon(n: number): string {
  return `${formatAmount(n)}원`;
}
export function formatSignedWon(amount: number, direction: "in" | "out"): string {
  return `${direction === "in" ? "+" : "-"}${formatAmount(amount)}원`;
}

const GROUPS: Record<string, number[]> = {
  demo: [6, 2, 6],
  kb: [6, 2, 6],
  kakao: [4, 2, 7],
  toss: [4, 4, 4],
  kbank: [3, 3, 6],
  shinhan: [3, 3, 6],
  woori: [4, 3, 6],
  hana: [3, 6, 5],
  nh: [3, 4, 4, 2],
  ibk: [3, 6, 2, 3],
};
export function formatAccountNumber(bankCode: string | null | undefined, number: string): string {
  const d = digitsOnly(number);
  const groups = bankCode ? GROUPS[bankCode] : undefined;
  if (!groups || groups.reduce((a, b) => a + b, 0) !== d.length) return d;
  const parts: string[] = [];
  let i = 0;
  for (const g of groups) {
    parts.push(d.slice(i, i + g));
    i += g;
  }
  return parts.join("-");
}
export function maskAccountNumber(formatted: string): string {
  const parts = formatted.split("-");
  if (parts.length < 3) return formatted;
  const last = parts[parts.length - 1];
  return [parts[0], ...parts.slice(1, -1).map((p) => "*".repeat(p.length)), "*".repeat(Math.max(0, last.length - 3)) + last.slice(-3)].join("-");
}
export function maskName(name: string): string {
  if (name.length <= 1) return name;
  if (name.length === 2) return `${name[0]}*`;
  return `${name[0]}${"*".repeat(name.length - 2)}${name[name.length - 1]}`;
}
export function accountTail(number: string): string {
  return digitsOnly(number).slice(-4);
}

const parts = (s: string) => {
  const [date, time = "00:00:00"] = s.split(" ");
  const [y, m, d] = date.split("-");
  return { y, m, d, time };
};
export const fmtListTime = (s: string) => {
  const p = parts(s);
  return `${p.m}.${p.d} ${p.time}`;
};
export const fmtFullTime = (s: string) => {
  const p = parts(s);
  return `${p.y}.${p.m}.${p.d} ${p.time}`;
};
export const fmtDate = (s: string) => {
  const p = parts(s);
  return `${p.y}.${p.m}.${p.d}`;
};
export const fmtMonth = (s: string) => {
  const p = parts(s);
  return `${p.y}.${p.m}`;
};
export const fmtPushTime = (s: string) => {
  const p = parts(s);
  return `${p.m}/${p.d} ${p.time.slice(0, 5)}`;
};
