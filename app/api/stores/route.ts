export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getPool } from "@lib/db";

export async function GET() {
  try {
    const result = await getPool().query(
      "SELECT id, name, location, created_at FROM stores ORDER BY created_at DESC"
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Unable to load stores", error);
    return NextResponse.json(
      { error: "Database service unavailable" },
      { status: 503 }
    );
  }
}

/*this file takes the imported json file request from the pool and exports it to the return NextResponse json. The code is wrapped in try and catch which the catch will return a error if the json request gives an error message*/

//wrote this because I was having trouble connecting to the database and wanted to verify the env var was being read correctly
//console.log("Database URL:", process.env.DATABASE_URL); (test)
