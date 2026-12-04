import type { Account, AppInfo, Lookup, TransferResult } from "../../api/types";

/** Everything chosen so far in the send flow. */
export type SendDraft = Lookup & {
  amount: number;
  /** "받는 분 통장 표시" — defaults to the sender's name. */
  recipientDisplay: string;
  /** "내 통장 표시" — defaults to the recipient's name. */
  myDisplay: string;
  memo: string;
};

export type SendContext = {
  app: AppInfo;
  account: Account;
};

export type RecipientStepProps = SendContext & {
  onBack: () => void;
  onPicked: (recipient: Lookup) => void;
};

export type AmountStepProps = SendContext & {
  draft: SendDraft;
  onCancel: () => void;
  onConfirm: (amount: number) => void;
};

export type ConfirmStepProps = SendContext & {
  draft: SendDraft;
  onChange: (patch: Partial<SendDraft>) => void;
  /** Go back to pick another recipient ("변경"). */
  onChangeRecipient: () => void;
  /** Re-open the amount keypad (tapping the amount). */
  onEditAmount: () => void;
  onCancel: () => void;
  onDone: (result: TransferResult) => void;
};
