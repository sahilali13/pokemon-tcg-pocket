import { db } from "@/db";
import { persons } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  db.delete(persons)
    .where(eq(persons.id, parseInt(id)))
    .run();
  return NextResponse.json({ success: true });
}