import { NextResponse } from "next/server";
import { getTransaction } from "@/lib/store";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/transactions/[id]">
) {
  const { id } = await params;
  const tx = getTransaction(id);
  if (!tx) {
    return NextResponse.json({ error: "거래를 찾을 수 없습니다." }, { status: 404 });
  }
  return NextResponse.json(tx);
}
