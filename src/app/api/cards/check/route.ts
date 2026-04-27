import { db } from "@/db";
import { cards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "code required" }, { status: 400 });
  }

  const normalized = normalizeCode(code);
  if (!normalized) {
    return NextResponse.json({ exists: false, valid: false });
  }

  const card = db.select().from(cards).where(eq(cards.id, normalized)).get();
  return NextResponse.json({
    exists: !!card,
    valid: true,
    id: normalized,
    card: card ?? null,
  });
}
