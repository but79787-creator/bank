export const digitsOnly = (s: string) => s.replace(/\D/g, "");

export function formatAmount(n: number): string {
  return n.toLocaleString("ko-KR");
}
export function formatWon(n: number): string {
  return `${formatAmount(n)}원`;
}

const GROUPS: Record<string, number[]> = {
  demo: [6, 2, 6],
  bean: [4, 2, 6],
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
