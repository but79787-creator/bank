import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as demoSeed from "./seed/demo.mjs";
import * as beanSeed from "./seed/bean.mjs";

const SEEDS = { demo: demoSeed, bean: beanSeed };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  bank_code TEXT NOT NULL,
  product_name TEXT NOT NULL,
  nickname TEXT,
  number TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  balance INTEGER NOT NULL,
  overdraft_limit INTEGER NOT NULL DEFAULT 0,
  pin TEXT NOT NULL,
  pin_fail_count INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  occurred_at TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('in','out')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  balance_after INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'normal',
  bank_code TEXT,
  account_number TEXT,
  holder_name TEXT,
  recipient_display TEXT,
  my_display TEXT,
  memo TEXT,
  fee INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_tx_account_time ON transactions(account_id, occurred_at DESC);
CREATE TABLE IF NOT EXISTS directory (
  bank_code TEXT NOT NULL,
  account_number TEXT NOT NULL,
  holder_name TEXT NOT NULL,
  PRIMARY KEY (bank_code, account_number)
);
CREATE TABLE IF NOT EXISTS favorites (
  bank_code TEXT NOT NULL,
  account_number TEXT NOT NULL,
  PRIMARY KEY (bank_code, account_number)
);
`;

export function openDb(app) {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(ROOT, "data", app);
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, "bank.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  const seeded = db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get();
  if (!seeded) seed(db, app);
  return db;
}

export function tx(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function seed(db, app) {
  const { SEED_ACCOUNT, SEED_DIRECTORY, SEED_USER, buildSeedTransactions } = SEEDS[app] ?? demoSeed;
  tx(db, () => {
    db.exec("DELETE FROM transactions; DELETE FROM accounts; DELETE FROM directory; DELETE FROM favorites; DELETE FROM meta;");
    const a = SEED_ACCOUNT;
    db.prepare(
      `INSERT INTO accounts (id, bank_code, product_name, nickname, number, owner_name, balance, overdraft_limit, pin, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    ).run(a.id, a.bankCode, a.productName, a.nickname, a.number, a.ownerName, a.balance, a.overdraftLimit, a.pin);

    const insertTx = db.prepare(
      `INSERT INTO transactions (account_id, occurred_at, kind, title, direction, amount, balance_after, status,
        bank_code, account_number, holder_name, recipient_display, my_display)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const rows = buildSeedTransactions().reverse();
    for (const r of rows) {
      insertTx.run(
        a.id, r.occurredAt, r.kind, r.title, r.direction, r.amount, r.balanceAfter, r.status ?? "normal",
        r.bankCode ?? null, r.accountNumber ?? null, r.holderName ?? null, r.recipientDisplay ?? null, r.myDisplay ?? null
      );
    }

    const insertDir = db.prepare("INSERT INTO directory (bank_code, account_number, holder_name) VALUES (?, ?, ?)");
    for (const d of SEED_DIRECTORY) insertDir.run(d.bankCode, d.accountNumber, d.holderName);

    const setMeta = db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)");
    setMeta.run("seeded", "1");
    setMeta.run("userName", SEED_USER.name);
    setMeta.run("userGrade", SEED_USER.grade);
  });
}
