export const runtime = "nodejs";
//expanding the metrics so that it includes the daily reviews and the kpis
import { NextResponse } from "next/server";
import { getPool } from "@lib/db";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id: storeId } = await ctx.params;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storeId)) {
    return NextResponse.json({ error: "Invalid store id" }, { status: 400 });
  }

  try {
    const pool = getPool();

    // this combines daily series which is easy for charts
    const daily = await pool.query(
      `
      SELECT
        s.day,
        s.revenue,
        s.transactions,
        s.refunds,
        l.labor_hours,
        l.labor_cost,
        CASE WHEN s.revenue = 0 THEN NULL
             ELSE ROUND((l.labor_cost / s.revenue) * 100, 2)
        END AS labor_percent,
        CASE WHEN s.transactions = 0 THEN NULL
             ELSE ROUND((s.refunds::numeric / s.transactions), 4)
        END AS refund_rate
      FROM sales_daily s
      LEFT JOIN labor_daily l
        ON l.store_id = s.store_id AND l.day = s.day
      WHERE s.store_id = $1
      ORDER BY s.day ASC
      `,
      [storeId]
    );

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

    // summary of the KPIs over the returned period
    const kpis = await pool.query(
      `
      WITH s AS (
        SELECT
          COALESCE(SUM(revenue), 0) AS revenue,
          COALESCE(SUM(transactions), 0) AS tx,
          COALESCE(SUM(refunds), 0) AS refunds
        FROM sales_daily
        WHERE store_id = $1
      ),
      l AS (
        SELECT
          COALESCE(SUM(labor_cost), 0) AS labor_cost,
          COALESCE(SUM(labor_hours), 0) AS labor_hours
        FROM labor_daily
        WHERE store_id = $1
      ),
      r AS (
        SELECT AVG(rating)::numeric(4,2) AS avg_rating
        FROM reviews
        WHERE store_id = $1
      )
      SELECT
        s.revenue AS total_revenue,
        s.tx AS total_transactions,
        s.refunds AS total_refunds,
        l.labor_cost AS total_labor_cost,
        l.labor_hours AS total_labor_hours,
        CASE WHEN s.revenue = 0 THEN NULL
             ELSE ROUND((l.labor_cost / s.revenue) * 100, 2)
        END AS labor_percent,
        CASE WHEN s.tx = 0 THEN NULL
             ELSE ROUND((s.refunds::numeric / s.tx), 4)
        END AS refund_rate,
        r.avg_rating
      FROM s, l, r;
      `,
      [storeId]
    );

    const k = kpis.rows[0] ?? null;

    //we can add some helper conversions here
    const num = (v: any) => (v === null ? null : Number(v));
    const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

    //take the ratings from mapping 1..5 to -2..+2 for the charts
    const reviewRows = reviews.rows as Array<{ rating: number | string }>;
    let sentiment: number | null = null;

    if (reviewRows.length > 0) {
      const averageRating = reviewRows.reduce((sum, review) => sum + Number(review.rating), 0) / reviewRows.length;
      //want to convery the average rating to 0..5
      sentiment = Math.round(averageRating * 10) / 10;
    }

    const laborPct = k?.labor_percent == null ? null : num(k.labor_percent); // in percent (e.g. 28.5)
    const refundRate = k?.refund_rate == null ? null : num(k.refund_rate);  // fraction (e.g. 0.032)
    const sent = sentiment == null ? null : sentiment; 

    let healthScore = 85 //standard health score
    if (laborPct != null) healthScore -= Math.max(0, laborPct - 28) * 1.2 // penalize labor % to about 28% at a rate of 1.2 points per percentage point
    if (refundRate != null) healthScore -= refundRate * 400 // penalize refund rate about 12% at a rate of 150 points per percentage point
    if (sent != null) healthScore += (sent - 3.8) * 6 // reward sentiment above 4, penalize below 4, at a rate of 5 points per half star
    healthScore = Math.round(clamp(healthScore, 0, 100));
    //alerts

    type Level = "high" | "medium" | "low";
    const alerts: Array<{ level: Level; text: string }> = [];
    if (laborPct != null && laborPct > 32) alerts.push({ level: "high", text: "High labor costs (labor % above target)." });
    else if (laborPct != null && laborPct > 29) alerts.push({ level: "medium", text: "Labor % trending high." });

    if (refundRate != null && refundRate > 0.035) alerts.push({ level: "medium", text: "Refund rate elevated." });

    if (sent != null && sent < 3.2) alerts.push({ level: "high", text: "Negative customer sentiment in recent reviews." });
    else if (sent != null && sent < 3.6) alerts.push({ level: "medium", text: "Customer sentiment slipping." });

    // mock action plan from alerts (always 3 items max)
    const actionPlan: Array<{ priority: number; issue: string; evidence: string; nextStep: string }> = [];

    const pushPlan = (issue: string, evidence: string, nextStep: string) => {
      if (actionPlan.length < 3) actionPlan.push({ priority: actionPlan.length + 1, issue, evidence, nextStep });
    };
    if (laborPct != null && laborPct > 29) {
      pushPlan(
        "High labor cost",
        `Labor % is ${laborPct.toFixed(1)}%, above the recommended threshold of 29%.`,
        "Compare labor % across days to identify trends and root causes. Look for days with unusually high labor % and investigate what happened on those days (e.g. overstaffing, low sales, etc)."
      );
    }
    if (refundRate != null && refundRate > 0.03) {
      pushPlan(
        "Refund rate elevated",
        `Refund rate is ${(refundRate * 100).toFixed(2)}%.`,
        "Sample refunded tickets and tag reasons; address top 1–2 root causes with a short SOP."
      );
    }
    
    if (sent != null && sent < 3.6) {
      pushPlan(
        "Customer feedback trending negative",
        `Recent sentiment is ~${sent.toFixed(1)}★.`,
        "Scan last 10 reviews for repeated themes (speed, accuracy, cleanliness); assign one owner per theme."
      );
    }
    
    // will have to fill remaining slots with generic actions if needed
    //const actionPlan: Array<{ title: string; description: string; action: string }> = [];
    while (actionPlan.length < 3) {
      pushPlan(
        "Maintain operational consistency",
        "No major alerts triggered, but monitor core KPIs daily.",
        "Set a weekly cadence: review labor%, refunds, and rating; note anomalies and actions taken."
      );
    }

    return NextResponse.json({
      storeId,
      daily: daily.rows,     //this makes the charts
      reviews: reviews.rows,
      kpis: k,
      sentiment,
      healthScore,
      alerts,
      actionPlan,
    });
  } catch (error) {
    console.error(`Unable to load metrics for store ${storeId}`, error);
    return NextResponse.json(
      { error: "Database service unavailable" },
      { status: 503 }
    );
  }
}
