// All people, account numbers and merchants below are fictional. Amounts,
// times and running balances follow the reference recording so screens can be
// compared frame by frame.

export const SEED_USER = { name: "김실습", grade: "패밀리" };

export const SEED_ACCOUNT = {
  id: "acc-main",
  bankCode: "demo",
  productName: "실습ONE통장",
  nickname: "비상금",
  number: "901234-56-780039",
  ownerName: "김실습",
  balance: -390204,
  overdraftLimit: 500000,
  pin: "1234",
};

export const SEED_DIRECTORY = [
  { bankCode: "kakao", accountNumber: "3333014567890", holderName: "이서준" },
  { bankCode: "busan", accountNumber: "10120034", holderName: "(주)실습페이" },
  { bankCode: "kakao", accountNumber: "3333025678901", holderName: "박하은" },
  { bankCode: "kbank", accountNumber: "100200300400", holderName: "강민재" },
  { bankCode: "shinhan", accountNumber: "110123456789", holderName: "정우진" },
  { bankCode: "toss", accountNumber: "100012345678", holderName: "최도윤" },
  { bankCode: "hana", accountNumber: "35791024680107", holderName: "윤지아" },
  { bankCode: "nh", accountNumber: "3021234567891", holderName: "한예준" },
];

const KNOWN = [
  ["2026-11-18 15:41:58", "스마트출금", "이서준", "out", 1, { bankCode: "kakao", accountNumber: "3333014567890", holderName: "이서준", recipientDisplay: "김실습", myDisplay: "이서준" }],
  ["2026-11-18 14:53:34", "자동입금", "최도윤", "in", 100000],
  ["2026-11-18 11:28:48", "스마트입금", "포인트적립50일", "in", 8000],
  ["2026-11-18 09:21:31", "스마트출금", "(주)실습페이", "out", 50000, { bankCode: "busan", accountNumber: "10120034", holderName: "(주)실습페이", recipientDisplay: "김실습", myDisplay: "(주)실습페이" }],
  ["2026-11-18 08:14:01", "체크카드", "카카오_택시_0", "out", 7900],
  ["2026-11-18 08:02:22", "체크카드", "카카오_택시_선승인", "in", 7800, { status: "cancel" }],
  ["2026-11-18 08:02:18", "체크카드", "카카오_택시_선승인", "out", 7800, { status: "canceled" }],
  ["2026-11-18 00:55:35", "오픈뱅킹", "토스페이", "out", 41700],
  ["2026-11-18 00:43:46", "전자금융", "정우진", "in", 100000],
  ["2026-11-17 12:58:58", "스마트출금", "(주)실습페이", "out", 50000, { bankCode: "busan", accountNumber: "10120034", holderName: "(주)실습페이", recipientDisplay: "김실습", myDisplay: "(주)실습페이" }],
  ["2026-11-17 11:19:11", "스마트출금", "(주)실습페이", "out", 50000, { bankCode: "busan", accountNumber: "10120034", holderName: "(주)실습페이", recipientDisplay: "김실습", myDisplay: "(주)실습페이" }],
  ["2026-11-17 10:20:33", "오픈뱅킹", "네이버페이", "out", 13323],
  ["2026-11-17 09:05:40", "체크카드", "실습카페_역삼점", "out", 6500],
  ["2026-11-17 08:31:12", "체크카드", "실습편의점_역삼점", "out", 4800],
  ["2026-11-16 21:37:15", "체크카드", "실습한식_역삼점", "out", 11000],
  ["2026-11-16 20:48:36", "체크카드", "실습갈비_역삼점", "out", 63200],
  ["2026-11-16 18:30:57", "스마트출금", "박하은", "out", 50000, { bankCode: "kakao", accountNumber: "3333025678901", holderName: "박하은", recipientDisplay: "김실습", myDisplay: "박하은" }],
  ["2026-11-16 18:19:25", "전자금융", "실습정산금", "in", 250000],
  ["2026-11-16 17:57:51", "스마트출금", "(주)실습페이", "out", 30000, { bankCode: "busan", accountNumber: "10120034", holderName: "(주)실습페이", recipientDisplay: "김실습", myDisplay: "(주)실습페이" }],
  ["2026-11-16 17:52:30", "전자금융", "정우진", "in", 30000],
  ["2026-11-16 10:54:42", "스마트출금", "강민재", "out", 20000, { bankCode: "kbank", accountNumber: "100200300400", holderName: "강민재", recipientDisplay: "김실습", myDisplay: "강민재" }],
];

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FILLER = [
  { kind: "체크카드", dir: "out", titles: ["실습편의점_역삼점", "실습카페_역삼점", "실습분식", "실습마트_선릉점", "카카오_택시_0", "실습베이커리"], min: 2500, max: 38000 },
  { kind: "오픈뱅킹", dir: "out", titles: ["토스페이", "네이버페이", "카카오페이"], min: 5000, max: 60000 },
  { kind: "자동이체", dir: "out", titles: ["실습통신요금", "실습보험료", "실습구독서비스"], min: 9900, max: 89000 },
  { kind: "스마트출금", dir: "out", titles: ["박하은", "이서준", "강민재", "(주)실습페이"], min: 10000, max: 50000 },
  { kind: "전자금융", dir: "in", titles: ["정우진", "실습정산금", "최도윤"], min: 10000, max: 300000 },
  { kind: "자동입금", dir: "in", titles: ["최도윤", "실습환급금"], min: 10000, max: 150000 },
];

const DIRECTORY_BY_NAME = Object.fromEntries(SEED_DIRECTORY.map((d) => [d.holderName, d]));

function pad(n) {
  return String(n).padStart(2, "0");
}

function fmt(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

// Returns newest-first rows with running balances that chain exactly.
export function buildSeedTransactions() {
  const rows = [];
  let after = SEED_ACCOUNT.balance;
  for (const [at, kind, title, dir, amount, extra = {}] of KNOWN) {
    rows.push({ occurredAt: at, kind, title, direction: dir, amount, balanceAfter: after, ...extra });
    after = dir === "out" ? after + amount : after - amount;
  }

  const rand = mulberry32(20261118);
  let cursor = Date.UTC(2026, 10, 16, 9, 12, 5);
  const stop = Date.UTC(2026, 7, 19, 0, 0, 0);
  const floor = -SEED_ACCOUNT.overdraftLimit;
  while (true) {
    cursor -= Math.floor((8 + rand() * 30) * 3600 * 1000);
    if (cursor < stop) break;
    let pick = FILLER[Math.floor(rand() * FILLER.length)];
    let amount = Math.round((pick.min + rand() * (pick.max - pick.min)) / 100) * 100;
    if (pick.dir === "in" && after - amount < floor) {
      pick = FILLER[0];
      amount = Math.round((pick.min + rand() * (pick.max - pick.min)) / 100) * 100;
    }
    if (pick.dir === "out" && after + amount > 600000) {
      pick = FILLER[4];
    }
    const title = pick.titles[Math.floor(rand() * pick.titles.length)];
    const d = new Date(cursor);
    const extra = {};
    const dir = DIRECTORY_BY_NAME[title];
    if (pick.kind === "스마트출금" && dir) {
      Object.assign(extra, { bankCode: dir.bankCode, accountNumber: dir.accountNumber, holderName: dir.holderName, recipientDisplay: SEED_USER.name, myDisplay: title });
    }
    rows.push({ occurredAt: fmt(d), kind: pick.kind, title, direction: pick.dir, amount, balanceAfter: after, ...extra });
    after = pick.dir === "out" ? after + amount : after - amount;
  }
  return rows;
}
