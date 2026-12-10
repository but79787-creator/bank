export const APP_BANKS = {
  demo: "demo",
  bean: "bean",
};

export const BANKS = [
  { code: "demo", name: "실습은행", short: "실습", color: "#FFBC00", textColor: "#3C2A00", mark: "실" },
  { code: "bean", name: "콩뱅크", short: "콩뱅크", color: "#FEE500", textColor: "#191919", mark: "콩" },
  { code: "kakao", name: "카카오뱅크", short: "카카오뱅크", color: "#FFE300", textColor: "#3C1E1E", mark: "B" },
  { code: "toss", name: "토스뱅크", short: "토스뱅크", color: "#0064FF", textColor: "#FFFFFF", mark: "T" },
  { code: "kbank", name: "케이뱅크", short: "케이뱅크", color: "#1A1F71", textColor: "#FFFFFF", mark: "K" },
  { code: "kb", name: "국민은행", short: "KB국민", color: "#FFBC00", textColor: "#3C2A00", mark: "KB" },
  { code: "shinhan", name: "신한은행", short: "신한", color: "#0046FF", textColor: "#FFFFFF", mark: "S" },
  { code: "woori", name: "우리은행", short: "우리", color: "#0067AC", textColor: "#FFFFFF", mark: "W" },
  { code: "hana", name: "하나은행", short: "하나", color: "#1A7E6F", textColor: "#FFFFFF", mark: "H" },
  { code: "nh", name: "농협은행", short: "NH농협", color: "#02A64F", textColor: "#FFFFFF", mark: "NH" },
  { code: "ibk", name: "기업은행", short: "IBK기업", color: "#0F4C9A", textColor: "#FFFFFF", mark: "IBK" },
  { code: "busan", name: "부산은행", short: "부산", color: "#D7141A", textColor: "#FFFFFF", mark: "BNK" },
  { code: "kyongnam", name: "경남은행", short: "경남", color: "#D7141A", textColor: "#FFFFFF", mark: "BNK" },
  { code: "im", name: "iM뱅크", short: "iM뱅크", color: "#00A0E2", textColor: "#FFFFFF", mark: "iM" },
  { code: "sc", name: "SC제일은행", short: "SC제일", color: "#0473EA", textColor: "#FFFFFF", mark: "SC" },
  { code: "citi", name: "한국씨티은행", short: "씨티", color: "#056DAE", textColor: "#FFFFFF", mark: "C" },
  { code: "post", name: "우체국", short: "우체국", color: "#E60012", textColor: "#FFFFFF", mark: "P" },
  { code: "mg", name: "새마을금고", short: "새마을", color: "#00A1E4", textColor: "#FFFFFF", mark: "MG" },
  { code: "suhyup", name: "수협은행", short: "수협", color: "#0072BC", textColor: "#FFFFFF", mark: "Sh" },
];

export function findBank(code) {
  return BANKS.find((b) => b.code === code);
}
