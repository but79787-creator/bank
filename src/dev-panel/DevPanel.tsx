import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, api, devApi } from "../api/client";
import type { Bank, DevState, Transaction, TxStatus } from "../api/types";
import { formatAccountNumber, formatWon } from "../demo/bank";
import { emitDataChanged, useDataVersion } from "../demo/notify";
import "./dev-panel.css";

const RECORDING_CLOCK = "2026-11-18 15:45:00";
const MAX_PIN_FAILS = 5;
const POLL_MS = 2000;
const GRADES = ["패밀리", "베스트", "그랜드", "프리미엄", "MVP"];
const KINDS = ["스마트출금", "스마트입금", "체크카드", "오픈뱅킹", "자동이체", "자동입금", "전자금융", "타행이체", "ATM출금", "이자"];
const PAIRED_KIND: Record<string, Record<"in" | "out", string>> = {
  스마트입금: { in: "스마트입금", out: "스마트출금" },
  스마트출금: { in: "스마트입금", out: "스마트출금" },
  자동입금: { in: "자동입금", out: "자동이체" },
  자동이체: { in: "자동입금", out: "자동이체" },
};
const STATUS_LABEL: Record<TxStatus, string> = { normal: "정상", cancel: "취소 거래", canceled: "취소된 거래" };
const OPEN_KEY = "devpanel-open";

function readFlag(key: string) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string, on: boolean) {
  try {
    if (on) sessionStorage.setItem(key, "1");
    else sessionStorage.removeItem(key);
  } catch {
    return;
  }
}

function initialVisibility() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("dev")) writeFlag("dev", true);
  return { capture: params.has("capture") || readFlag("capture"), forced: readFlag("dev") };
}

function useNarrowScreen() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 500px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 500px)");
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

const toInputTime = (kst: string) => kst.replace(" ", "T");
const fromInputTime = (v: string) => {
  const s = v.replace("T", " ");
  return s.length === 16 ? `${s}:00` : s;
};

function parseKst(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]) : NaN;
}

function formatKst(epoch: number) {
  const d = new Date(epoch + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

function errorText(e: unknown) {
  if (e instanceof ApiError) return `${e.message} (${e.status})`;
  if (e instanceof TypeError) return "서버에 연결할 수 없습니다.";
  return e instanceof Error ? e.message : "알 수 없는 오류가 발생했습니다.";
}

const parseAmount = (s: string) => (s.trim() === "" || s.trim() === "-" ? NaN : Number(s.replace(/,/g, "")));

function useRunner() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 2500);
    return () => clearTimeout(t);
  }, [done]);

  const fail = useCallback((message: string) => {
    setDone(null);
    setError(message);
  }, []);

  const succeed = useCallback((message: string) => {
    setError(null);
    setDone(message);
  }, []);

  const run = useCallback(async (task: () => Promise<unknown>, okText = "저장했습니다.") => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      await task();
      setDone(okText);
      emitDataChanged();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, done, run, fail, succeed };
}

type Runner = ReturnType<typeof useRunner>;

function Status({ runner }: { runner: Runner }) {
  if (runner.error) return <p className="dp-msg dp-msg--error" role="alert">{runner.error}</p>;
  if (runner.done) return <p className="dp-msg dp-msg--ok">{runner.done}</p>;
  return null;
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="dp-section">
      <div className="dp-section__head">
        <h3 className="dp-section__title">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, wide, group }: { label: string; children: ReactNode; wide?: boolean; group?: boolean }) {
  const className = wide ? "dp-field dp-field--wide" : "dp-field";
  if (group) {
    return (
      <div className={className} role="group" aria-label={label}>
        <span className="dp-field__label">{label}</span>
        {children}
      </div>
    );
  }
  return (
    <label className={className}>
      <span className="dp-field__label">{label}</span>
      {children}
    </label>
  );
}

function AmountInput({ value, onChange, signed, placeholder }: { value: string; onChange: (v: string) => void; signed?: boolean; placeholder?: string }) {
  const handle = (raw: string) => {
    const negative = signed && raw.trim().startsWith("-");
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    const body = digits ? Number(digits).toLocaleString("ko-KR") : "";
    onChange(negative ? `-${body}` : body);
  };
  return (
    <input
      className="dp-input dp-input--num"
      inputMode="numeric"
      value={value}
      placeholder={placeholder}
      onChange={(e) => handle(e.target.value)}
    />
  );
}

function ClockSection({ state, offset }: { state: DevState; offset: number }) {
  const runner = useRunner();
  const [tick, setTick] = useState(() => Date.now());
  const [custom, setCustom] = useState(() => toInputTime(state.now));

  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const mode =
    state.clock === "real" ? "실제 시각" : state.clock === RECORDING_CLOCK ? "녹화 시각부터 진행" : `${state.clock}부터 진행`;

  const applyCustom = (e: FormEvent) => {
    e.preventDefault();
    const start = fromInputTime(custom);
    if (Number.isNaN(parseKst(start))) return runner.fail("날짜와 시각을 모두 입력해 주세요.");
    void setClock(start, "시계를 바꿨습니다.");
  };

  const setClock = (start: string, okText: string) =>
    runner.run(async () => {
      const r = await devApi.setClock(start);
      setCustom(toInputTime(r.now));
    }, okText);

  return (
    <Section title="시계">
      <div className="dp-clock">
        <span className="dp-clock__now">{formatKst(tick + offset)}</span>
        <span className="dp-clock__mode">{mode}</span>
      </div>
      <div className="dp-row">
        <button
          type="button"
          className="dp-btn"
          disabled={runner.busy}
          onClick={() => setClock(RECORDING_CLOCK, "녹화 시각으로 맞췄습니다.")}
        >
          녹화 시각(2026-11-18 15:45:00)으로
        </button>
        <button type="button" className="dp-btn" disabled={runner.busy} onClick={() => setClock("real", "실제 시각으로 맞췄습니다.")}>
          실제 시각
        </button>
      </div>
      <form className="dp-row" onSubmit={applyCustom}>
        <input
          className="dp-input dp-grow"
          type="datetime-local"
          step={1}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          aria-label="사용자 지정 시각"
        />
        <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
          적용
        </button>
      </form>
      <Status runner={runner} />
    </Section>
  );
}

function UserForm({ user, runner }: { user: DevState["user"]; runner: Runner }) {
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState(user.grade);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !grade.trim()) return runner.fail("이름과 등급을 입력해 주세요.");
    void runner.run(() => devApi.setUser({ name, grade }));
  };
  return (
    <form className="dp-grid" onSubmit={submit}>
      <Field label="이름">
        <input className="dp-input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="등급">
        <input className="dp-input" value={grade} maxLength={10} list="dp-grades" onChange={(e) => setGrade(e.target.value)} />
      </Field>
      <datalist id="dp-grades">
        {GRADES.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
      <div className="dp-actions dp-field--wide">
        <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
          저장
        </button>
      </div>
    </form>
  );
}

function UserSection({ state }: { state: DevState }) {
  const runner = useRunner();
  return (
    <Section title="사용자">
      <UserForm key={`${state.user.name}|${state.user.grade}`} user={state.user} runner={runner} />
      <Status runner={runner} />
    </Section>
  );
}

function AccountForm({ account, runner }: { account: DevState["accounts"][number]; runner: Runner }) {
  const [balance, setBalance] = useState(account.balance.toLocaleString("ko-KR"));
  const [limit, setLimit] = useState(account.overdraftLimit.toLocaleString("ko-KR"));
  const [nickname, setNickname] = useState(account.nickname ?? "");
  const [productName, setProductName] = useState(account.productName);
  const [ownerName, setOwnerName] = useState(account.ownerName);
  const [pin, setPin] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const b = parseAmount(balance);
    const l = parseAmount(limit);
    if (!Number.isSafeInteger(b)) return runner.fail("잔액을 확인해 주세요.");
    if (!Number.isSafeInteger(l) || l < 0) return runner.fail("마이너스 한도를 확인해 주세요.");
    if (!productName.trim() || !ownerName.trim()) return runner.fail("상품명과 예금주를 입력해 주세요.");
    if (pin && !/^\d{4}$/.test(pin)) return runner.fail("비밀번호는 숫자 4자리입니다.");
    void runner
      .run(() =>
        devApi.updateAccount(account.id, {
          balance: b,
          overdraftLimit: l,
          nickname: nickname.trim(),
          productName: productName.trim(),
          ownerName: ownerName.trim(),
          ...(pin ? { pin } : {}),
        })
      )
      .then((ok) => ok && setPin(""));
  };

  return (
    <form className="dp-grid" onSubmit={submit}>
      <Field label="잔액">
        <AmountInput value={balance} onChange={setBalance} signed />
      </Field>
      <Field label="마이너스 한도">
        <AmountInput value={limit} onChange={setLimit} />
      </Field>
      <Field label="별명">
        <input className="dp-input" value={nickname} maxLength={20} placeholder="없음" onChange={(e) => setNickname(e.target.value)} />
      </Field>
      <Field label="예금주">
        <input className="dp-input" value={ownerName} maxLength={20} onChange={(e) => setOwnerName(e.target.value)} />
      </Field>
      <Field label="상품명" wide>
        <input className="dp-input" value={productName} maxLength={40} onChange={(e) => setProductName(e.target.value)} />
      </Field>
      <Field label="계좌 비밀번호">
        <input
          className="dp-input dp-input--num"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          maxLength={4}
          placeholder="바꿀 때만 4자리"
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
        />
      </Field>
      <div className="dp-actions dp-field--end">
        <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
          저장
        </button>
      </div>
    </form>
  );
}

function AccountSection({ state, accountId, onSelect }: { state: DevState; accountId: string; onSelect: (id: string) => void }) {
  const runner = useRunner();
  const account = state.accounts.find((a) => a.id === accountId);
  if (!account) return null;
  const formKey = [account.id, account.balance, account.overdraftLimit, account.nickname, account.productName, account.ownerName].join("|");
  return (
    <Section
      title="계좌"
      aside={
        state.accounts.length > 1 ? (
          <select className="dp-input dp-input--compact" value={accountId} onChange={(e) => onSelect(e.target.value)} aria-label="계좌 선택">
            {state.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nickname || a.productName}
              </option>
            ))}
          </select>
        ) : null
      }
    >
      <div className="dp-summary">
        <span className="dp-summary__num">
          {account.bankShort} {formatAccountNumber(account.bankCode, account.number)}
        </span>
        <dl className="dp-summary__stats">
          <div>
            <dt>출금가능금액</dt>
            <dd>{formatWon(account.available)}</dd>
          </div>
          <div>
            <dt>비밀번호 오류</dt>
            <dd className={account.pinFailCount > 0 ? "dp-warn" : undefined}>
              {account.pinFailCount}회{account.pinFailCount >= MAX_PIN_FAILS && <small> · 이체 제한</small>}
            </dd>
          </div>
        </dl>
      </div>
      <AccountForm key={formKey} account={account} runner={runner} />
      <div className="dp-row">
        <button
          type="button"
          className="dp-btn"
          disabled={runner.busy || account.pinFailCount === 0}
          onClick={() => runner.run(() => devApi.updateAccount(account.id, { resetPinFails: true }), "비밀번호 오류 횟수를 초기화했습니다.")}
        >
          비밀번호 오류 초기화
        </button>
      </div>
      <Status runner={runner} />
    </Section>
  );
}

type TxDraft = {
  occurredAt: string;
  kind: string;
  title: string;
  direction: "in" | "out";
  amount: string;
  status: TxStatus;
  memo: string;
};

const draftOf = (t: Transaction): TxDraft => ({
  occurredAt: toInputTime(t.occurredAt),
  kind: t.kind,
  title: t.title,
  direction: t.direction,
  amount: t.amount.toLocaleString("ko-KR"),
  status: t.status,
  memo: t.memo ?? "",
});

function draftBody(d: TxDraft): Partial<Transaction> | string {
  const occurredAt = fromInputTime(d.occurredAt);
  if (Number.isNaN(parseKst(occurredAt))) return "거래일시를 입력해 주세요.";
  if (!d.kind.trim() || !d.title.trim()) return "구분과 내용을 입력해 주세요.";
  const amount = parseAmount(d.amount);
  if (!Number.isSafeInteger(amount) || amount < 1) return "금액은 1원 이상이어야 합니다.";
  return { occurredAt, kind: d.kind.trim(), title: d.title.trim(), direction: d.direction, amount, status: d.status, memo: d.memo.trim() || null };
}

function TxFields({ draft, onChange }: { draft: TxDraft; onChange: (d: TxDraft) => void }) {
  const set = <K extends keyof TxDraft>(k: K, v: TxDraft[K]) => onChange({ ...draft, [k]: v });
  return (
    <>
      <Field label="거래일시" wide>
        <input className="dp-input" type="datetime-local" step={1} value={draft.occurredAt} onChange={(e) => set("occurredAt", e.target.value)} />
      </Field>
      <Field label="구분">
        <input className="dp-input" value={draft.kind} list="dp-kinds" maxLength={40} onChange={(e) => set("kind", e.target.value)} />
      </Field>
      <Field label="내용">
        <input className="dp-input" value={draft.title} maxLength={40} onChange={(e) => set("title", e.target.value)} />
      </Field>
      <Field label="입출금" group>
        <div className="dp-seg" role="radiogroup">
          {(["in", "out"] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={draft.direction === d}
              className={draft.direction === d ? `dp-seg__opt dp-seg__opt--on dp-seg__opt--${d}` : "dp-seg__opt"}
              onClick={() => onChange({ ...draft, direction: d, kind: PAIRED_KIND[draft.kind]?.[d] ?? draft.kind })}
            >
              {d === "in" ? "입금" : "출금"}
            </button>
          ))}
        </div>
      </Field>
      <Field label="금액">
        <AmountInput value={draft.amount} onChange={(v) => set("amount", v)} />
      </Field>
      <Field label="상태">
        <select className="dp-input" value={draft.status} onChange={(e) => set("status", e.target.value as TxStatus)}>
          {(Object.keys(STATUS_LABEL) as TxStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]} ({s})
            </option>
          ))}
        </select>
      </Field>
      <Field label="메모">
        <input className="dp-input" value={draft.memo} maxLength={20} placeholder="없음" onChange={(e) => set("memo", e.target.value)} />
      </Field>
    </>
  );
}

function TxEditor({ tx, onClose, onDeleted }: { tx: Transaction; onClose: () => void; onDeleted: () => void }) {
  const runner = useRunner();
  const [draft, setDraft] = useState(() => draftOf(tx));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = draftBody(draft);
    if (typeof body === "string") return runner.fail(body);
    void runner.run(() => devApi.updateTransaction(tx.id, body));
  };

  const remove = () => void runner.run(() => devApi.deleteTransaction(tx.id)).then((ok) => ok && onDeleted());

  return (
    <form className="dp-grid dp-tx__editor" onSubmit={submit}>
      <TxFields draft={draft} onChange={setDraft} />
      <div className="dp-actions dp-field--wide">
        {confirmDelete ? (
          <>
            <span className="dp-confirm">삭제할까요?</span>
            <button type="button" className="dp-btn dp-btn--danger" disabled={runner.busy} onClick={remove}>
              삭제
            </button>
            <button type="button" className="dp-btn" onClick={() => setConfirmDelete(false)}>
              취소
            </button>
          </>
        ) : (
          <>
            <button type="button" className="dp-btn dp-btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
              삭제
            </button>
            <span className="dp-grow" />
            <button type="button" className="dp-btn" onClick={onClose}>
              닫기
            </button>
            <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
              저장
            </button>
          </>
        )}
      </div>
      <div className="dp-field--wide">
        <Status runner={runner} />
      </div>
    </form>
  );
}

function TxAdd({ accountId, serverNow, runner, onClose }: { accountId: string; serverNow: () => string; runner: Runner; onClose: () => void }) {
  const [draft, setDraft] = useState<TxDraft>(() => ({
    occurredAt: toInputTime(serverNow()),
    kind: "스마트입금",
    title: "",
    direction: "in",
    amount: "",
    status: "normal",
    memo: "",
  }));
  const [adjust, setAdjust] = useState(true);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = draftBody(draft);
    if (typeof body === "string") return runner.fail(body);
    void runner.run(() => devApi.addTransaction(accountId, { ...body, adjustBalance: adjust }), "거래를 추가했습니다.").then((ok) => ok && onClose());
  };

  return (
    <form className="dp-grid dp-tx__add" onSubmit={submit}>
      <TxFields draft={draft} onChange={setDraft} />
      <label className="dp-check dp-field--wide">
        <input type="checkbox" checked={adjust} onChange={(e) => setAdjust(e.target.checked)} />
        <span>
          잔액에 반영
          <small>{adjust ? "계좌 잔액이 이 거래만큼 바뀝니다." : "현재 잔액은 그대로 두고 과거 잔액이 다시 계산됩니다."}</small>
        </span>
      </label>
      <div className="dp-actions dp-field--wide">
        <span className="dp-grow" />
        <button type="button" className="dp-btn" onClick={onClose}>
          취소
        </button>
        <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
          추가
        </button>
      </div>
    </form>
  );
}

const shortTime = (s: string) => `${s.slice(2, 4)}.${s.slice(5, 7)}.${s.slice(8, 10)} ${s.slice(11, 16)}`;

function TxSection({ accountId, serverNow, version, polled }: { accountId: string; serverNow: () => string; version: number; polled: number }) {
  const runner = useRunner();
  const [items, setItems] = useState<Transaction[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .transactions(accountId, { months: 12 })
      .then((r) => {
        if (!alive) return;
        setItems(r.items);
        setLoadError(null);
      })
      .catch((e) => alive && setLoadError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [accountId, version, polled]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!items || !q) return items ?? [];
    return items.filter((t) =>
      [t.title, t.kind, t.memo ?? "", t.occurredAt, shortTime(t.occurredAt), String(t.amount), t.amount.toLocaleString("ko-KR")].some((v) =>
        v.toLowerCase().includes(q)
      )
    );
  }, [items, query]);

  const onDeleted = () => {
    setEditing(null);
    runner.succeed("거래를 삭제했습니다.");
  };

  return (
    <Section
      title="거래내역"
      aside={
        <button type="button" className="dp-btn dp-btn--small" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
          {adding ? "닫기" : "+ 거래 추가"}
        </button>
      }
    >
      {adding && <TxAdd accountId={accountId} serverNow={serverNow} runner={runner} onClose={() => setAdding(false)} />}
      <Status runner={runner} />
      <div className="dp-row">
        <input className="dp-input dp-grow" type="search" placeholder="내용, 구분, 메모, 날짜, 금액 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
        <span className="dp-count">{items ? `${shown.length}건` : ""}</span>
      </div>
      <p className="dp-hint">최근 12개월 · 거래 후 잔액은 현재 잔액을 기준으로 서버가 다시 계산합니다.</p>
      {loadError && <p className="dp-msg dp-msg--error" role="alert">{loadError}</p>}
      <datalist id="dp-kinds">
        {KINDS.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <ul className="dp-tx">
        {items === null && !loadError && <li className="dp-tx__empty">불러오는 중…</li>}
        {items !== null && shown.length === 0 && <li className="dp-tx__empty">거래내역이 없습니다.</li>}
        {shown.map((t) => (
          <li key={t.id} className={editing === t.id ? "dp-tx__item dp-tx__item--open" : "dp-tx__item"}>
            <button type="button" className="dp-tx__row" onClick={() => setEditing(editing === t.id ? null : t.id)} aria-expanded={editing === t.id}>
              <span className="dp-tx__main">
                <span className="dp-tx__meta">
                  {shortTime(t.occurredAt)} · {t.kind}
                  {t.status !== "normal" && <span className="dp-tag">{STATUS_LABEL[t.status]}</span>}
                </span>
                <span className="dp-tx__title">
                  {t.title}
                  {t.memo && <span className="dp-tx__memo"> · {t.memo}</span>}
                </span>
              </span>
              <span className="dp-tx__nums">
                <span className={`dp-tx__amount dp-tx__amount--${t.direction}`}>
                  {t.direction === "in" ? "+" : "-"}
                  {t.amount.toLocaleString("ko-KR")}
                </span>
                <span className="dp-tx__after">{t.balanceAfter.toLocaleString("ko-KR")}</span>
              </span>
            </button>
            {editing === t.id && <TxEditor key={t.id} tx={t} onClose={() => setEditing(null)} onDeleted={onDeleted} />}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function DirectorySection({ state, banks }: { state: DevState; banks: Bank[] }) {
  const runner = useRunner();
  const [bankCode, setBankCode] = useState("kakao");
  const [accountNumber, setAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const bankBy = useMemo(() => new Map(banks.map((b) => [b.code, b])), [banks]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (accountNumber.length < 6) return runner.fail("계좌번호는 6자리 이상 숫자로 입력해 주세요.");
    if (!holderName.trim()) return runner.fail("예금주를 입력해 주세요.");
    void runner
      .run(() => devApi.addDirectory({ bankCode, accountNumber, holderName: holderName.trim() }), "예금주를 등록했습니다.")
      .then((ok) => {
        if (!ok) return;
        setAccountNumber("");
        setHolderName("");
      });
  };

  return (
    <Section title="예금주 조회 목록">
      <p className="dp-hint">이체할 때 계좌번호로 조회되는 예금주입니다. 같은 은행·계좌번호면 예금주가 바뀝니다.</p>
      <ul className="dp-dir">
        {state.directory.map((d) => (
          <li key={`${d.bankCode}-${d.accountNumber}`} className="dp-dir__item">
            <span className="dp-dir__bank">{bankBy.get(d.bankCode)?.short ?? d.bankCode}</span>
            <span className="dp-dir__num">{formatAccountNumber(d.bankCode, d.accountNumber)}</span>
            <span className="dp-dir__name">{d.holderName}</span>
          </li>
        ))}
        {state.directory.length === 0 && <li className="dp-tx__empty">등록된 예금주가 없습니다.</li>}
      </ul>
      <form className="dp-grid" onSubmit={submit}>
        <Field label="은행">
          <select className="dp-input" value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
            {banks.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="예금주">
          <input className="dp-input" value={holderName} maxLength={20} onChange={(e) => setHolderName(e.target.value)} />
        </Field>
        <Field label="계좌번호" wide>
          <input
            className="dp-input dp-input--num"
            inputMode="numeric"
            value={accountNumber}
            maxLength={20}
            placeholder="숫자만"
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        <div className="dp-actions dp-field--wide">
          <button type="submit" className="dp-btn dp-btn--primary" disabled={runner.busy}>
            추가
          </button>
        </div>
      </form>
      <Status runner={runner} />
    </Section>
  );
}

function ResetSection() {
  const runner = useRunner();
  const [confirming, setConfirming] = useState(false);
  const reset = () => runner.run(() => devApi.reset(), "처음 상태로 되돌렸습니다.").then(() => setConfirming(false));
  return (
    <Section title="전체 초기화">
      <p className="dp-hint">계좌, 거래내역, 예금주 목록, 사용자, 시계를 처음 상태로 되돌립니다.</p>
      <div className="dp-row">
        {confirming ? (
          <>
            <span className="dp-confirm">정말 초기화할까요?</span>
            <button type="button" className="dp-btn dp-btn--danger" disabled={runner.busy} onClick={reset}>
              초기화
            </button>
            <button type="button" className="dp-btn" onClick={() => setConfirming(false)}>
              취소
            </button>
          </>
        ) : (
          <button type="button" className="dp-btn dp-btn--ghost-danger" onClick={() => setConfirming(true)}>
            전체 초기화
          </button>
        )}
      </div>
      <Status runner={runner} />
    </Section>
  );
}

const signature = (s: DevState) => JSON.stringify({ ...s, now: null });

function PanelBody() {
  const version = useDataVersion();
  const [snap, setSnap] = useState<{ state: DevState; offset: number } | null>(null);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [polled, setPolled] = useState(0);
  const sig = useRef("");

  const load = useCallback((fromPoll: boolean) => {
    const at = Date.now();
    return devApi.state().then(
      (s) => {
        setError(null);
        const next = signature(s);
        if (fromPoll && next === sig.current) return;
        if (fromPoll) setPolled((n) => n + 1);
        sig.current = next;
        setSnap({ state: s, offset: parseKst(s.now) + 500 - (at + Date.now()) / 2 });
        setAccountId((cur) => (cur && s.accounts.some((a) => a.id === cur) ? cur : (s.accounts[0]?.id ?? null)));
      },
      (e) => setError(errorText(e))
    );
  }, []);

  useEffect(() => {
    void load(false);
  }, [load, version]);

  useEffect(() => {
    const t = setInterval(() => void load(true), POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    api.banks().then(setBanks, (e) => setError(errorText(e)));
  }, []);

  const offset = snap?.offset ?? 0;
  const serverNow = useCallback(() => formatKst(Date.now() + offset), [offset]);

  if (!snap) {
    return error ? <p className="dp-msg dp-msg--error dp-pad" role="alert">{error}</p> : <p className="dp-hint dp-pad">불러오는 중…</p>;
  }
  const { state } = snap;

  return (
    <>
      {error && <p className="dp-msg dp-msg--error dp-pad" role="alert">{error}</p>}
      <ClockSection state={state} offset={offset} />
      <UserSection state={state} />
      {accountId && <AccountSection state={state} accountId={accountId} onSelect={setAccountId} />}
      {accountId && <TxSection key={accountId} accountId={accountId} serverNow={serverNow} version={version} polled={polled} />}
      <DirectorySection state={state} banks={banks} />
      <ResetSection />
    </>
  );
}

export default function DevPanel() {
  const [{ capture, forced }] = useState(initialVisibility);
  const narrow = useNarrowScreen();
  const [open, setOpen] = useState(() => readFlag(OPEN_KEY));

  const toggle = useCallback((next: boolean) => {
    setOpen(next);
    writeFlag(OPEN_KEY, next);
  }, []);

  const hidden = capture || (narrow && !forced);

  useEffect(() => {
    if (!open || hidden) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.isComposing && toggle(false);
    window.addEventListener("keydown", onKey);
    document.body.classList.add("dp-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("dp-open");
    };
  }, [open, hidden, toggle]);

  if (hidden) return null;

  return (
    <div className="dp">
      {!open && (
        <button type="button" className="dp-fab" onClick={() => toggle(true)} aria-label="관리 패널 열기" title="관리 패널">
          <span aria-hidden>🔔</span>
        </button>
      )}
      {open && (
        <aside className="dp-drawer" aria-label="관리 패널">
          <header className="dp-drawer__head">
            <h2 className="dp-drawer__title">
              <span aria-hidden>🔔</span> 관리 패널
            </h2>
            <button type="button" className="dp-close" onClick={() => toggle(false)} aria-label="닫기">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          <div className="dp-drawer__body">
            <PanelBody />
          </div>
        </aside>
      )}
    </div>
  );
}
