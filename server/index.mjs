import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { openDb, seed, tx } from "./db.mjs";
import { APP_BANKS, BANKS, findBank } from "./banks.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const APP = argValue("app", process.env.APP ?? "demo");
const PORTS = { demo: 8788, bean: 8789 };
const TX_KIND = { demo: { out: "스마트출금", in: "스마트입금" }, bean: { out: "이체", in: "이체" } };
const PORT = Number(argValue("port", process.env.PORT ?? PORTS[APP] ?? 8788));
const SERVE = args.includes("--serve");
const DEFAULT_CLOCKS = { demo: "2026-11-18 15:45:00", bean: "2026-12-09 16:15:28" };
const DEFAULT_CLOCK = DEFAULT_CLOCKS[APP] ?? DEFAULT_CLOCKS.demo;
const MAX_PIN_FAILS = 5;

const db = openDb(APP);

// ---- clock -----------------------------------------------------------------
// The demo clock starts at a fixed moment (the reference recording's time) on
// every boot and then runs in real time, so seeded history lines up with "now".
let bootEpoch = Date.now();

function getMeta(key) {
  return db.prepare("SELECT value FROM meta WHERE key = ?").get(key)?.value ?? null;
}
function setMeta(key, value) {
  if (value === null) db.prepare("DELETE FROM meta WHERE key = ?").run(key);
  else db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

const pad = (n) => String(n).padStart(2, "0");
function kstParts(epoch) {
  const d = new Date(epoch + 9 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}
function parseKst(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s);
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]);
}
function clockStart() {
  const v = getMeta("clockStart");
  if (v === "real") return null;
  return v ?? DEFAULT_CLOCK;
}
function nowEpoch() {
  const start = clockStart();
  if (!start) return Date.now();
  return parseKst(start) + (Date.now() - bootEpoch);
}
const nowKst = () => kstParts(nowEpoch());

// ---- mapping ---------------------------------------------------------------
function mapAccount(r) {
  const bank = findBank(r.bank_code);
  return {
    id: r.id,
    bankCode: r.bank_code,
    bankName: bank?.name ?? r.bank_code,
    bankShort: bank?.short ?? r.bank_code,
    productName: r.product_name,
    nickname: r.nickname,
    number: r.number,
    ownerName: r.owner_name,
    balance: r.balance,
    overdraftLimit: r.overdraft_limit,
    available: Math.max(0, r.balance + r.overdraft_limit),
  };
}

function mapTx(r) {
  const bank = r.bank_code ? findBank(r.bank_code) : null;
  return {
    id: r.id,
    accountId: r.account_id,
    occurredAt: r.occurred_at,
    kind: r.kind,
    title: r.title,
    direction: r.direction,
    amount: r.amount,
    balanceAfter: r.balance_after,
    status: r.status,
    bankCode: r.bank_code,
    bankName: bank?.name ?? null,
    bankShort: bank?.short ?? null,
    accountNumber: r.account_number,
    holderName: r.holder_name,
    recipientDisplay: r.recipient_display,
    myDisplay: r.my_display,
    memo: r.memo,
    fee: r.fee,
  };
}

const getAccountRow = (id) => db.prepare("SELECT * FROM accounts WHERE id = ?").get(id);
const digits = (s) => String(s ?? "").replace(/\D/g, "");

// Keeps the account's current balance fixed and rewrites every row's
// balance_after by walking backwards from it.
function recomputeBalances(accountId) {
  const acc = getAccountRow(accountId);
  const rows = db.prepare("SELECT id, direction, amount FROM transactions WHERE account_id = ? ORDER BY occurred_at DESC, id DESC").all(accountId);
  const update = db.prepare("UPDATE transactions SET balance_after = ? WHERE id = ?");
  let after = acc.balance;
  for (const r of rows) {
    update.run(after, r.id);
    after = r.direction === "out" ? after + r.amount : after - r.amount;
  }
}

class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

// ---- app -------------------------------------------------------------------
const app = express();
app.use(express.json());

const txKind = TX_KIND[APP] ?? TX_KIND.demo;

app.get("/api/app", (_req, res) => {
  const bank = findBank(APP_BANKS[APP] ?? APP);
  res.json({
    app: APP,
    bank,
    user: { name: getMeta("userName"), grade: getMeta("userGrade") },
    now: nowKst(),
    clock: clockStart() ?? "real",
  });
});

app.get("/api/banks", (_req, res) => res.json(BANKS));

app.get("/api/accounts", (_req, res) => {
  res.json(db.prepare("SELECT * FROM accounts ORDER BY sort, id").all().map(mapAccount));
});

app.get("/api/accounts/:id", (req, res) => {
  const row = getAccountRow(req.params.id);
  if (!row) throw new HttpError(404, "계좌를 찾을 수 없습니다.");
  res.json(mapAccount(row));
});

app.get("/api/accounts/:id/transactions", (req, res) => {
  const row = getAccountRow(req.params.id);
  if (!row) throw new HttpError(404, "계좌를 찾을 수 없습니다.");
  const months = Math.min(12, Math.max(1, Number(req.query.months ?? 3) || 3));
  const type = ["in", "out"].includes(req.query.type) ? req.query.type : "all";
  const order = req.query.order === "asc" ? "ASC" : "DESC";
  const now = nowEpoch();
  const toDate = kstParts(now).slice(0, 10);
  const from = new Date(now + 9 * 3600 * 1000);
  from.setUTCMonth(from.getUTCMonth() - months);
  from.setUTCDate(from.getUTCDate() + 1);
  const fromDate = `${from.getUTCFullYear()}-${pad(from.getUTCMonth() + 1)}-${pad(from.getUTCDate())}`;
  const params = [row.id, `${fromDate} 00:00:00`, `${toDate} 23:59:59`];
  let sql = "SELECT * FROM transactions WHERE account_id = ? AND occurred_at BETWEEN ? AND ?";
  if (type !== "all") {
    sql += " AND direction = ?";
    params.push(type);
  }
  sql += ` ORDER BY occurred_at ${order}, id ${order}`;
  res.json({ from: fromDate, to: toDate, items: db.prepare(sql).all(...params).map(mapTx) });
});

app.get("/api/transactions/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(Number(req.params.id));
  if (!row) throw new HttpError(404, "거래내역을 찾을 수 없습니다.");
  res.json({ transaction: mapTx(row), account: mapAccount(getAccountRow(row.account_id)) });
});

app.patch("/api/transactions/:id", (req, res) => {
  const memo = typeof req.body?.memo === "string" ? req.body.memo.slice(0, 20) : null;
  const r = db.prepare("UPDATE transactions SET memo = ? WHERE id = ?").run(memo || null, Number(req.params.id));
  if (!r.changes) throw new HttpError(404, "거래내역을 찾을 수 없습니다.");
  res.json(mapTx(db.prepare("SELECT * FROM transactions WHERE id = ?").get(Number(req.params.id))));
});

app.get("/api/recipients", (req, res) => {
  const tab = req.query.tab ?? "recent";
  if (tab === "mine") {
    const items = db.prepare("SELECT * FROM accounts ORDER BY sort, id").all().map((a) => {
      const bank = findBank(a.bank_code);
      return { bankCode: a.bank_code, bankName: bank?.name, bankShort: bank?.short, accountNumber: digits(a.number), holderName: a.nickname || a.product_name, favorite: false, mine: true };
    });
    return res.json(items);
  }
  const favs = new Set(db.prepare("SELECT bank_code || ':' || account_number AS k FROM favorites").all().map((r) => r.k));
  const order = tab === "frequent" ? "cnt DESC, last DESC" : "last DESC";
  const rows = db.prepare(
    `SELECT bank_code, account_number, holder_name, MAX(occurred_at) AS last, COUNT(*) AS cnt
     FROM transactions WHERE direction = 'out' AND account_number IS NOT NULL
     GROUP BY bank_code, account_number ORDER BY ${order} LIMIT 30`
  ).all();
  let items = rows.map((r) => {
    const bank = findBank(r.bank_code);
    return { bankCode: r.bank_code, bankName: bank?.name, bankShort: bank?.short, accountNumber: r.account_number, holderName: r.holder_name, favorite: favs.has(`${r.bank_code}:${r.account_number}`), lastAt: r.last, count: r.cnt };
  });
  if (tab === "fast") items = items.filter((i) => i.favorite);
  res.json(items);
});

app.put("/api/favorites", (req, res) => {
  const { bankCode, accountNumber, favorite } = req.body ?? {};
  if (!findBank(bankCode) || !digits(accountNumber)) throw new HttpError(400, "잘못된 요청입니다.");
  if (favorite) db.prepare("INSERT OR IGNORE INTO favorites (bank_code, account_number) VALUES (?, ?)").run(bankCode, digits(accountNumber));
  else db.prepare("DELETE FROM favorites WHERE bank_code = ? AND account_number = ?").run(bankCode, digits(accountNumber));
  res.json({ ok: true });
});

app.get("/api/lookup", (req, res) => {
  const bankCode = String(req.query.bank ?? "");
  const accountNumber = digits(req.query.account);
  const bank = findBank(bankCode);
  if (!bank || accountNumber.length < 6) throw new HttpError(400, "은행과 계좌번호를 확인해 주세요.");
  const own = db.prepare("SELECT * FROM accounts").all().find((a) => a.bank_code === bankCode && digits(a.number) === accountNumber);
  const hit = own
    ? { holder_name: own.owner_name }
    : db.prepare("SELECT holder_name FROM directory WHERE bank_code = ? AND account_number = ?").get(bankCode, accountNumber);
  if (!hit) throw new HttpError(404, "입금계좌 정보를 확인해 주세요.");
  res.json({ bankCode, bankName: bank.name, bankShort: bank.short, accountNumber, holderName: hit.holder_name });
});

app.post("/api/transfers", (req, res) => {
  const { fromAccountId, bankCode, accountNumber, amount, recipientDisplay, myDisplay, memo, pin } = req.body ?? {};
  const acct = digits(accountNumber);
  if (typeof fromAccountId !== "string" || !findBank(bankCode) || acct.length < 6) throw new HttpError(400, "이체 정보를 확인해 주세요.");
  if (!Number.isSafeInteger(amount) || amount < 1) throw new HttpError(400, "이체금액을 확인해 주세요.");
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) throw new HttpError(400, "계좌비밀번호 4자리를 입력해 주세요.");

  const result = tx(db, () => {
    const from = getAccountRow(fromAccountId);
    if (!from) throw new HttpError(404, "출금계좌를 찾을 수 없습니다.");
    if (from.pin_fail_count >= MAX_PIN_FAILS) throw new HttpError(423, "비밀번호 오류 횟수를 초과했습니다.", { failCount: from.pin_fail_count });
    if (from.pin !== pin) {
      db.prepare("UPDATE accounts SET pin_fail_count = pin_fail_count + 1 WHERE id = ?").run(from.id);
      return { pinError: from.pin_fail_count + 1 };
    }
    db.prepare("UPDATE accounts SET pin_fail_count = 0 WHERE id = ?").run(from.id);

    const own = db.prepare("SELECT * FROM accounts").all().find((a) => a.bank_code === bankCode && digits(a.number) === acct);
    const holder = own?.owner_name ?? db.prepare("SELECT holder_name FROM directory WHERE bank_code = ? AND account_number = ?").get(bankCode, acct)?.holder_name;
    if (!holder) throw new HttpError(404, "입금계좌 정보를 확인해 주세요.");
    if (own?.id === from.id) throw new HttpError(400, "출금계좌와 같은 계좌로는 이체할 수 없습니다.");
    if (from.balance + from.overdraft_limit < amount) throw new HttpError(422, "출금가능금액이 부족합니다.");

    const at = nowKst();
    const newBalance = from.balance - amount;
    const rDisp = (typeof recipientDisplay === "string" && recipientDisplay.trim()) || from.owner_name;
    const mDisp = (typeof myDisplay === "string" && myDisplay.trim()) || holder;
    db.prepare("UPDATE accounts SET balance = ? WHERE id = ?").run(newBalance, from.id);
    const ins = db.prepare(
      `INSERT INTO transactions (account_id, occurred_at, kind, title, direction, amount, balance_after, bank_code, account_number, holder_name, recipient_display, my_display, memo)
       VALUES (?, ?, ?, ?, 'out', ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(from.id, at, txKind.out, mDisp.slice(0, 20), amount, newBalance, bankCode, acct, holder, rDisp.slice(0, 20), mDisp.slice(0, 20), typeof memo === "string" && memo ? memo.slice(0, 20) : null);

    if (own) {
      const ownNew = own.balance + amount;
      db.prepare("UPDATE accounts SET balance = ? WHERE id = ?").run(ownNew, own.id);
      db.prepare(
        `INSERT INTO transactions (account_id, occurred_at, kind, title, direction, amount, balance_after, bank_code, account_number, holder_name)
         VALUES (?, ?, ?, ?, 'in', ?, ?, ?, ?, ?)`
      ).run(own.id, at, txKind.in, rDisp.slice(0, 20), amount, ownNew, from.bank_code, digits(from.number), from.owner_name);
    }
    return { id: Number(ins.lastInsertRowid) };
  });

  if (result.pinError) {
    throw new HttpError(401, "계좌비밀번호가 일치하지 않습니다.", { failCount: result.pinError, maxFails: MAX_PIN_FAILS });
  }
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(result.id);
  res.status(201).json({ transaction: mapTx(row), account: mapAccount(getAccountRow(row.account_id)) });
});

// ---- dev panel -------------------------------------------------------------
app.get("/api/dev/state", (_req, res) => {
  res.json({
    clock: clockStart() ?? "real",
    defaultClock: DEFAULT_CLOCK,
    now: nowKst(),
    user: { name: getMeta("userName"), grade: getMeta("userGrade") },
    accounts: db.prepare("SELECT * FROM accounts ORDER BY sort, id").all().map((a) => ({ ...mapAccount(a), pinFailCount: a.pin_fail_count })),
    directory: db.prepare("SELECT bank_code AS bankCode, account_number AS accountNumber, holder_name AS holderName FROM directory ORDER BY holder_name").all(),
  });
});

app.patch("/api/dev/clock", (req, res) => {
  const start = req.body?.start;
  if (start === "real") setMeta("clockStart", "real");
  else if (start === null || start === undefined) setMeta("clockStart", null);
  else if (typeof start === "string" && parseKst(start) !== null) setMeta("clockStart", start);
  else throw new HttpError(400, "YYYY-MM-DD HH:MM:SS 형식으로 입력해 주세요.");
  bootEpoch = Date.now();
  res.json({ clock: clockStart() ?? "real", now: nowKst() });
});

app.patch("/api/dev/user", (req, res) => {
  const { name, grade } = req.body ?? {};
  if (typeof name === "string" && name.trim()) setMeta("userName", name.trim());
  if (typeof grade === "string" && grade.trim()) setMeta("userGrade", grade.trim());
  res.json({ name: getMeta("userName"), grade: getMeta("userGrade") });
});

app.patch("/api/dev/accounts/:id", (req, res) => {
  const row = getAccountRow(req.params.id);
  if (!row) throw new HttpError(404, "계좌를 찾을 수 없습니다.");
  const b = req.body ?? {};
  const fields = {
    balance: Number.isSafeInteger(b.balance) ? b.balance : row.balance,
    overdraft_limit: Number.isSafeInteger(b.overdraftLimit) && b.overdraftLimit >= 0 ? b.overdraftLimit : row.overdraft_limit,
    nickname: typeof b.nickname === "string" ? b.nickname : row.nickname,
    product_name: typeof b.productName === "string" && b.productName ? b.productName : row.product_name,
    owner_name: typeof b.ownerName === "string" && b.ownerName ? b.ownerName : row.owner_name,
    pin: typeof b.pin === "string" && /^\d{4}$/.test(b.pin) ? b.pin : row.pin,
    pin_fail_count: b.resetPinFails ? 0 : row.pin_fail_count,
  };
  tx(db, () => {
    db.prepare(
      "UPDATE accounts SET balance = ?, overdraft_limit = ?, nickname = ?, product_name = ?, owner_name = ?, pin = ?, pin_fail_count = ? WHERE id = ?"
    ).run(fields.balance, fields.overdraft_limit, fields.nickname, fields.product_name, fields.owner_name, fields.pin, fields.pin_fail_count, row.id);
    recomputeBalances(row.id);
  });
  res.json(mapAccount(getAccountRow(row.id)));
});

function validTxBody(b, partial) {
  const out = {};
  if (b.occurredAt !== undefined) {
    if (typeof b.occurredAt !== "string" || parseKst(b.occurredAt) === null) throw new HttpError(400, "거래일시 형식을 확인해 주세요.");
    out.occurred_at = b.occurredAt;
  }
  for (const [k, col] of [["kind", "kind"], ["title", "title"], ["memo", "memo"], ["recipientDisplay", "recipient_display"], ["myDisplay", "my_display"], ["holderName", "holder_name"]]) {
    if (b[k] !== undefined) out[col] = b[k] === null ? null : String(b[k]).slice(0, 40);
  }
  if (b.direction !== undefined) {
    if (!["in", "out"].includes(b.direction)) throw new HttpError(400, "입출금 구분을 확인해 주세요.");
    out.direction = b.direction;
  }
  if (b.amount !== undefined) {
    if (!Number.isSafeInteger(b.amount) || b.amount < 1) throw new HttpError(400, "금액을 확인해 주세요.");
    out.amount = b.amount;
  }
  if (b.status !== undefined) {
    if (!["normal", "cancel", "canceled"].includes(b.status)) throw new HttpError(400, "상태값을 확인해 주세요.");
    out.status = b.status;
  }
  if (b.bankCode !== undefined) {
    if (b.bankCode !== null && !findBank(b.bankCode)) throw new HttpError(400, "은행을 확인해 주세요.");
    out.bank_code = b.bankCode;
  }
  if (b.accountNumber !== undefined) out.account_number = b.accountNumber === null ? null : digits(b.accountNumber);
  if (!partial) {
    for (const req of ["occurred_at", "kind", "title", "direction", "amount"]) {
      if (out[req] === undefined) throw new HttpError(400, "필수 항목이 비어 있습니다.");
    }
  }
  return out;
}

app.post("/api/dev/accounts/:id/transactions", (req, res) => {
  const row = getAccountRow(req.params.id);
  if (!row) throw new HttpError(404, "계좌를 찾을 수 없습니다.");
  const f = validTxBody(req.body ?? {}, false);
  const adjust = req.body?.adjustBalance === true;
  const id = tx(db, () => {
    if (adjust) {
      const delta = f.direction === "in" ? f.amount : -f.amount;
      db.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ?").run(delta, row.id);
    }
    const cols = Object.keys(f);
    const r = db.prepare(
      `INSERT INTO transactions (account_id, balance_after, ${cols.join(", ")}) VALUES (?, 0, ${cols.map(() => "?").join(", ")})`
    ).run(row.id, ...cols.map((c) => f[c]));
    recomputeBalances(row.id);
    return Number(r.lastInsertRowid);
  });
  res.status(201).json(mapTx(db.prepare("SELECT * FROM transactions WHERE id = ?").get(id)));
});

app.patch("/api/dev/transactions/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(Number(req.params.id));
  if (!row) throw new HttpError(404, "거래내역을 찾을 수 없습니다.");
  const f = validTxBody(req.body ?? {}, true);
  const cols = Object.keys(f);
  tx(db, () => {
    if (cols.length) db.prepare(`UPDATE transactions SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`).run(...cols.map((c) => f[c]), row.id);
    recomputeBalances(row.account_id);
  });
  res.json(mapTx(db.prepare("SELECT * FROM transactions WHERE id = ?").get(row.id)));
});

app.delete("/api/dev/transactions/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM transactions WHERE id = ?").get(Number(req.params.id));
  if (!row) throw new HttpError(404, "거래내역을 찾을 수 없습니다.");
  tx(db, () => {
    db.prepare("DELETE FROM transactions WHERE id = ?").run(row.id);
    recomputeBalances(row.account_id);
  });
  res.status(204).end();
});

app.post("/api/dev/directory", (req, res) => {
  const { bankCode, accountNumber, holderName } = req.body ?? {};
  if (!findBank(bankCode) || digits(accountNumber).length < 6 || typeof holderName !== "string" || !holderName.trim()) {
    throw new HttpError(400, "은행, 계좌번호, 예금주를 확인해 주세요.");
  }
  db.prepare(
    "INSERT INTO directory (bank_code, account_number, holder_name) VALUES (?, ?, ?) ON CONFLICT(bank_code, account_number) DO UPDATE SET holder_name = excluded.holder_name"
  ).run(bankCode, digits(accountNumber), holderName.trim().slice(0, 20));
  res.status(201).json({ ok: true });
});

app.post("/api/dev/reset", (_req, res) => {
  seed(db, APP);
  bootEpoch = Date.now();
  res.json({ ok: true });
});

app.use("/api", (_req, _res) => {
  throw new HttpError(404, "없는 API입니다.");
});

if (SERVE) {
  const dist = path.join(ROOT, "dist", APP);
  if (!fs.existsSync(dist)) {
    console.error(`dist/${APP} 가 없습니다. 먼저 빌드하세요.`);
    process.exit(1);
  }
  app.use(express.static(dist));
  app.get("/{*splat}", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...err.extra });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "잘못된 요청 형식입니다." });
  console.error(err);
  res.status(500).json({ error: "일시적인 오류가 발생했습니다." });
});

app.listen(PORT, () => {
  console.log(`[${APP}] api on http://localhost:${PORT}${SERVE ? " (serving dist)" : ""}`);
});
