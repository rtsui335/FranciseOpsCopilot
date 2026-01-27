import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const storeId = params.id;

  // Sales trend
  const sales = await pool.query(
    `
    SELECT day, revenue, transactions, refunds
    FROM sales_daily
    WHERE store_id = $1
    ORDER BY day ASC
    LIMIT 14
    `,
    [storeId]
  );

  // Labor trend
  const labor = await pool.query(
    `
    SELECT day, labor_hours, labor_cost
    FROM labor_daily
    WHERE store_id = $1
    ORDER BY day ASC
    LIMIT 14
    `,
    [storeId]
  );

  // Recent reviews
  const reviews = await pool.query(
    `
    SELECT review_date, rating, review_text
    FROM reviews
    WHERE store_id = $1
    ORDER BY review_date DESC
    LIMIT 10
    `,
    [storeId]
  );

  return NextResponse.json({
    storeId,
    sales: sales.rows,
    labor: labor.rows,
    reviews: reviews.rows,
  });
}
