// All people, account numbers and merchants below are fictional. Amounts,
// times and running balances follow the reference recording so screens can be
// compared frame by frame.

export const SEED_USER = { name: "이실습", grade: "일반" };

export const SEED_ACCOUNT = {
  id: "acc-main",
  bankCode: "bean",
  productName: "모임통장",
  nickname: null,
  number: "333338104829",
  ownerName: "이실습",
  balance: 3,
  overdraftLimit: 0,
  pin: "1234",
};

export const SEED_DIRECTORY = [
  { bankCode: "hana", accountNumber: "110222333", holderName: "오지안" },
  { bankCode: "nh", accountNumber: "356044552900", holderName: "서하린" },
  { bankCode: "hana", accountNumber: "403910067301", holderName: "(주)콩페이솔루션" },
  { bankCode: "shinhan", accountNumber: "140015863601", holderName: "(주)콩페이" },
  { bankCode: "hana", accountNumber: "339910550201", holderName: "박나은" },
  { bankCode: "toss", accountNumber: "100221104201", holderName: "장도윤" },
  { bankCode: "nh", accountNumber: "352594699001", holderName: "최하준" },
  { bankCode: "shinhan", accountNumber: "110611880601", holderName: "오지안" },
];

const OJIAN = { bankCode: "hana", accountNumber: "110222333", holderName: "오지안" };
const outRow = (who) => ({ bankCode: who.bankCode, accountNumber: who.accountNumber, holderName: who.holderName, recipientDisplay: SEED_USER.name, myDisplay: who.holderName });

const KNOWN = [
  ["2026-12-09 12:36:00", "이체", "오지안", "out", 100000, outRow(OJIAN)],
  ["2026-12-09 12:18:38", "정산금", "정산금", "in", 100000],
  ["2026-12-05 16:32:05", "이체", "오지안", "out", 100, outRow(OJIAN)],
  ["2026-12-05 12:03:20", "이체", "오지안", "out", 149897, outRow(OJIAN)],
  ["2026-12-05 12:02:10", "정산금", "정산금", "in", 150000],
  ["2026-12-05 11:06:50", "이체", "오지안", "out", 1, outRow(OJIAN)],
  ["2026-12-05 11:06:10", "이체", "오지안", "in", 1],
  ["2026-12-05 01:08:41", "이체", "오지안", "out", 100000, outRow(OJIAN)],
  ["2026-12-05 01:04:15", "이체", "오지안", "in", 100000],
  ["2026-12-04 04:48:30", "이체", "오지안", "out", 100000, outRow(OJIAN)],
  ["2026-12-04 04:48:00", "이체", "오지안", "out", 560000, outRow(OJIAN)],
  ["2026-12-04 04:00:00", "정산금", "정산금", "in", 660000],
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
  { kind: "이체", dir: "out", titles: ["오지안", "박나은", "서하린"], min: 1000, max: 50000 },
  { kind: "정산금", dir: "in", titles: ["정산금"], min: 5000, max: 100000 },
  { kind: "이체", dir: "in", titles: ["오지안", "장도윤"], min: 1000, max: 50000 },
];

const DIRECTORY_BY_NAME = { 오지안: OJIAN, 박나은: { bankCode: "hana", accountNumber: "339910550201", holderName: "박나은" }, 서하린: { bankCode: "nh", accountNumber: "356044552900", holderName: "서하린" } };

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

  const rand = mulberry32(20261204);
  let cursor = Date.UTC(2026, 11, 4, 3, 59, 0);
  const stop = Date.UTC(2026, 8, 1, 0, 0, 0);
  const floor = -SEED_ACCOUNT.overdraftLimit;
  while (true) {
    cursor -= Math.floor((10 + rand() * 40) * 3600 * 1000);
    if (cursor < stop) break;
    let pick = FILLER[Math.floor(rand() * FILLER.length)];
    let amount = Math.round((pick.min + rand() * (pick.max - pick.min)) / 100) * 100;
    if (pick.dir === "in" && after - amount < floor) {
      pick = FILLER[0];
      amount = Math.round((pick.min + rand() * (pick.max - pick.min)) / 100) * 100;
    }
    if (pick.dir === "out" && after + amount > 300000) {
      pick = FILLER[1];
      amount = Math.round((pick.min + rand() * (pick.max - pick.min)) / 100) * 100;
    }
    const title = pick.titles[Math.floor(rand() * pick.titles.length)];
    const d = new Date(cursor);
    const extra = {};
    const who = DIRECTORY_BY_NAME[title];
    if (pick.kind === "이체" && pick.dir === "out" && who) Object.assign(extra, outRow(who));
    rows.push({ occurredAt: fmt(d), kind: pick.kind, title, direction: pick.dir, amount, balanceAfter: after, ...extra });
    after = pick.dir === "out" ? after + amount : after - amount;
  }
  return rows;
}
