export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getPool } from "../../../src/lib/db";

export async function GET() {
  try {
    const result = await getPool().query(
      "SELECT id, name, location, created_at FROM stores ORDER BY created_at DESC"
    );
    return NextResponse.json(result.rows);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 });
  }
}


//wrote this because I was having trouble connecting to the database and wanted to verify the env var was being read correctly
//console.log("Database URL:", process.env.DATABASE_URL);