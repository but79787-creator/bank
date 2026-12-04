import { NextResponse } from "next/server";
import {
  InsufficientFundsError,
  InvalidPinError,
  transfer,
} from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json();
  const { pin, toAccountNumber, toBankName, toName, amount, memo } = body ?? {};

  if (
    typeof pin !== "string" ||
    typeof toAccountNumber !== "string" ||
    typeof toBankName !== "string" ||
    typeof toName !== "string" ||
    typeof amount !== "number"
  ) {
    return NextResponse.json({ error: "입력값이 올바르지 않습니다." }, { status: 400 });
  }

  try {
    const tx = await transfer({ pin, toAccountNumber, toBankName, toName, amount, memo });
    return NextResponse.json(tx);
  } catch (err) {
    if (err instanceof InvalidPinError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof InsufficientFundsError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    const message = err instanceof Error ? err.message : "송금에 실패했습니다.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
