import { NextResponse } from "next/server";
import { getAccount } from "@/lib/store";

export async function GET() {
  return NextResponse.json(getAccount());
}
