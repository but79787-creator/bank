import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { Account, AppInfo, Lookup, TransferResult } from "../api/types";
import { formatAccountNumber, fmtPushTime, formatAmount, maskAccountNumber, maskName } from "./bank";
import { useLoadingWhile } from "./loading";
import { emitDataChanged, pushNotify } from "./notify";
import SendRecipient from "./send/SendRecipient";
import SendAmount from "./send/SendAmount";
import SendConfirm from "./send/SendConfirm";
import type { SendDraft } from "./send/types";
import "./demo-send.css";

type Step = "recipient" | "amount" | "confirm";
const STEPS: Step[] = ["recipient", "amount", "confirm"];

export type SendLocationState = { recipient?: Lookup; amount?: number } | null;

/**
 * Send flow container. Each step is its own URL (`/send?step=amount`) so the
 * browser/back gesture walks back through the steps; the draft lives here.
 * `/send` can be opened with `state.recipient` to skip straight to the amount.
 */
export default function DemoSend() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const requested = params.get("step") as Step | null;
  const [app, setApp] = useState<AppInfo | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [draft, setDraft] = useState<SendDraft | null>(null);

  useLoadingWhile(!app || !account);

  useEffect(() => {
    let alive = true;
    Promise.all([api.app(), api.accounts()]).then(([a, accs]) => {
      if (!alive) return;
      setApp(a);
      setAccount(accs[0] ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const startDraft = useCallback(
    (r: Lookup, amount = 0) => {
      if (!app) return;
      setDraft({ ...r, amount, recipientDisplay: app.user.name, myDisplay: r.holderName, memo: "" });
    },
    [app]
  );

  useEffect(() => {
    const preset = location.state as SendLocationState;
    if (preset?.recipient && app && !draft) {
      const amount = preset.amount && preset.amount > 0 ? preset.amount : 0;
      startDraft(preset.recipient, amount);
      navigate(amount ? "/send?step=confirm" : "/send?step=amount", { replace: true });
    }
  }, [location.state, app, draft, startDraft, navigate]);

  const toStep = (s: Step, replace = false) => navigate(s === "recipient" ? "/send" : `/send?step=${s}`, { replace });

  // A step needs the data of the previous ones; reloading mid-flow falls back.
  let step: Step = requested && STEPS.includes(requested) ? requested : "recipient";
  if (step !== "recipient" && !draft) step = "recipient";
  if (step === "confirm" && draft && draft.amount < 1) step = "amount";

  if (!app || !account) return null;
  const ctx = { app, account };

  const finish = (result: TransferResult) => {
    emitDataChanged();
    const t = result.transaction;
    const acct = maskAccountNumber(formatAccountNumber(account.bankCode, account.number));
    setTimeout(() => {
      pushNotify({
        title: `출금 ${formatAmount(t.amount)}원`,
        lines: [
          `${maskName(account.ownerName)}님 ${fmtPushTime(t.occurredAt)} ${acct} ${t.myDisplay ?? t.title}`,
          `스마트폰출금 ${formatAmount(t.amount)} 잔액${formatAmount(result.account.balance)}`,
        ],
      });
    }, 2000);
    navigate("/send/done", { replace: true, state: { result, draft } });
  };

  const exit = () => navigate("/", { replace: true });

  if (step === "recipient") {
    return (
      <SendRecipient
        {...ctx}
        onBack={exit}
        onPicked={(r) => {
          startDraft(r);
          toStep("amount");
        }}
      />
    );
  }
  if (step === "amount" && draft) {
    return (
      <SendAmount
        {...ctx}
        draft={draft}
        onCancel={exit}
        onConfirm={(amount) => {
          setDraft({ ...draft, amount });
          toStep("confirm");
        }}
      />
    );
  }
  return (
    <SendConfirm
      {...ctx}
      draft={draft!}
      onChange={(patch) => setDraft((d) => (d ? { ...d, ...patch } : d))}
      onChangeRecipient={() => toStep("recipient")}
      onEditAmount={() => navigate(-1)}
      onCancel={exit}
      onDone={finish}
    />
  );
}
