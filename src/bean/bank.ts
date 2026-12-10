export { digitsOnly, formatAmount, formatWon, formatAccountNumber } from "../shared/format";
import { digitsOnly, formatAmount } from "../shared/format";

export function formatSignedWon(amount: number, direction: "in" | "out"): string {
  return `${direction === "in" ? "+" : "-"}${formatAmount(amount)}원`;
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
export const fmtTime = (s: string) => parts(s).time.slice(0, 5);
