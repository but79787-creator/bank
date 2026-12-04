import { NextResponse } from "next/server";
import { findContactByAccountNumber, listContacts } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const accountNumber = searchParams.get("accountNumber");
  if (accountNumber) {
    const contact = findContactByAccountNumber(accountNumber);
    return NextResponse.json(contact ?? null);
  }
  return NextResponse.json(listContacts());
}
