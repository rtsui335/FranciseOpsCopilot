import { NextResponse } from "next/server";
import { getPool } from "pg";

/*const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});*/

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const storeId = params.id;

  // Sales trend
  try{
    const pool = getPool();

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

  const kpis = await pool.query(
    `
    WITH s AS (
      SELECT
        COALESCE(SUM(revenue), 0) AS total_revenue,
        COALESCE(SUM(transactions), 0) AS total_transactions,
        COALESCE(SUM(refunds), 0) AS total_refunds
      FROM sales_daily
      WHERE store_id = $1
        AND day >= CURRENT_DATE - INTERVAL '13 days'
    ),
    l AS (
      SELECT
        COALESCE(SUM(labor_cost), 0) AS total_labor_cost,
        COALESCE(SUM(labor_hours), 0) AS total_labor_hours
      FROM labor_daily
      WHERE store_id = $1
        AND day >= CURRENT_DATE - INTERVAL '13 days'
    ),
    r AS (
      SELECT
        AVG(rating)::numeric(4,2) AS avg_rating_10
      FROM reviews
      WHERE store_id = $1
    )
      SELECT
        s.total_revenue,
        s.total_transactions,
        s.total_refunds,
        l.total_labor_cost,
        l.total_labor_hours,
        r.avg_rating_10,
        CASE WHEN s.total_transactions = 0 THEN NULL
          ELSE (l.total_labor_cost / s.total_revenue) * 100
        END AS labor_cost_percent,
        CASE WHEHN s.total_transactions = 0 THEN NULL
          ELSE (s.total_refunds::numeric / s.total_transactions)
        END AS refund_rate,
        r.avg_rating_10
      FROM s, l, r
    `,
    [storeId]
  );

  return NextResponse.json({
    storeId,
    sales: sales.rows,
    labor: labor.rows,
    reviews: reviews.rows,
    kpis: kpis.rows[0],
  });
} catch (err: any){
   return NextResponse.json({ error: err?.message ?? String(err) }, { status: 500 });
   }
}

//purpose of this file is providing fetching and returning a key metric which stores the sales, labor, and reviews data for a specific store based on its ID and returns it as a JSON response
//connects to my postgresSQL database using a shared connection pool, (pg) reads a store id from the request params, performs three separate queries to get sales, labor, and review data for that store, and returns the combined data in the response