import type { Account, AppInfo, Lookup, TransferResult } from "../../api/types";

export type SendDraft = Lookup & {
  amount: number;
  recipientDisplay: string;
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
  onChangeRecipient: () => void;
  onConfirm: (amount: number) => void;
};

export type ConfirmStepProps = SendContext & {
  draft: SendDraft;
  onChange: (patch: Partial<SendDraft>) => void;
  onChangeRecipient: () => void;
  onEditAmount: () => void;
  onCancel: () => void;
  onDone: (result: TransferResult) => void;
};
