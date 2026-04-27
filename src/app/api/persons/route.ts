import { db } from "@/db";
import { persons } from "@/db/schema";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const all = db.select().from(persons).all();
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  try {
    const result = db
      .insert(persons)
      .values({ name: name.trim() })
      .returning()
      .get();
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Person already exists" },
      { status: 409 },
    );
  }
}