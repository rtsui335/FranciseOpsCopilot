import { headers } from "next/headers";
import styles from "./Dashboard.module.css";
import ChartsClient from "./ChartsClient";
import Link from "next/link";
import { getDemoMetrics } from "@lib/demo-data";

//setting each row type for sales and labor
//updates 1/29 - added types to sales labor reviews and metrics response
type DailyRow = {
  day: string; //Year month day
  revenue: string | number;
  transactions: number;
  refunds: number;
  labor_cost: string | number;
  labor_hours: string | number;
  labor_percent: string | number | null;
  refund_rate: string | number | null;
};

type ReviewRow = {
  review_date: string;
  rating: number;
  review_text?: string | null;
};

type MetricsResponse = {
  storeId: string;
  storeName?: string;
  daily: DailyRow[];
  reviews: ReviewRow[];
  healthScore: number;
  alerts: Array<{ level: "high" | "medium" | "low"; text: string }>;
  actionPlan: Array<{ priority: number; issue: string; evidence: string; nextStep: string }>;
};


async function baseUrl() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) throw new Error("Missing Host header");
  return `${proto}://${host}`;
}

function toNum(v: any) {
  if (v == null) return 0;
  const n = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function formatPct(n: number, digits = 1) {
  return `${(n * 100).toFixed(digits)}%`;
}

function formatDayLabel(iso: string) {
  // date format "01/25"
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function gaugeColor(score: number) {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#a3e635";
  if (score >= 40) return "#facc15";
  return "#ef4444";
}

//works the health gauge dynamic color
function HealthGauge({ score }: { score: number }) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const r = 44;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - s / 100);

  const stroke = gaugeColor(s);

  /*return (
    <div className={styles.gaugeWrap}>
      <svg viewBox="0 0 120 120" className={styles.gauge}>
        <circle cx="60" cy="60" r={r} className={styles.gaugeBg} />
        <circle
          cx="60"
          cy="60"
          r={r}
          className={styles.gaugeFg}
          //stroke = {stroke}
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={offset}
        />
        <text x="60" y="56" textAnchor="middle" className={styles.gaugeValue}>
          {s}
        </text>
        <text x="60" y="76" textAnchor="middle" className={styles.gaugeLabel}>
          Health Score
        </text>
      </svg>
    </div>
  );
}
*/
return (
  <svg viewBox="0 0 120 120" style={{ width: 120, height: 120 }}>
    <circle
      cx="60"
      cy="60"
      r={r}
      fill="none"
      stroke="rgba(255,255,255,0.18)"
      strokeWidth="10"
    />
    <circle
      cx="60"
      cy="60"
      r={r}
      fill="none"
      stroke={stroke}  //added this to have this cool dynamic color gauge            
      strokeWidth="10"
      strokeLinecap="round"
      strokeDasharray={`${c} ${c}`}
      strokeDashoffset={offset}
      style={{ transform: "rotate(-90deg)", transformOrigin: "60px 60px" }}
    />
    <text x="60" y="56" textAnchor="middle" fill="white" fontSize="22" fontWeight="900">
      {s}
    </text>
    <text x="60" y="76" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">
      Health Score
    </text>
  </svg>
);
}

export default async function StoreDashboard({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = await params;
  const storeId = resolved.id;
  if (!storeId) {
    return (
      <div style={{ padding: 24 }}>
        <h1>Missing store id</h1>
        <p>
          Make sure this file is at <code>app/stores/[id]/page.tsx</code> and you
          are visiting <code>/stores/&lt;uuid&gt;</code>.
        </p>
      </div>
    );
  }

  let data: MetricsResponse;
  let demoMode = false;
  try {
    const url = `${await baseUrl()}/api/stores/${storeId}/metrics`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Metrics request failed with ${res.status}`);
    data = await res.json();
  } catch (error) {
    console.warn("Metrics unavailable; showing demo dashboard.", error);
    data = getDemoMetrics(storeId);
    demoMode = true;
  }

  //const data: MetricsResponse = await res.json(); (dont need this anymore as of 2/4)

  //calculates the sales based on given data
  const sales = data.daily ?? [];
  const reviews = data.reviews ?? [];

  //KPI calculations section
  const revenueTotal = sales.reduce((sum, r) => sum + toNum(r.revenue), 0);
  const txTotal = sales.reduce((sum, r) => sum + (r.transactions ?? 0), 0);
  const refundsTotal = sales.reduce((sum, r) => sum + (r.refunds ?? 0), 0);
  const refundRate = txTotal > 0 ? refundsTotal / txTotal : 0;

  // Builds the chart series by day (from the sales)
  const chartSeries = sales.map((s) => {
    const rev = toNum(s.revenue);

    return {
      day: formatDayLabel(s.day),
      revenue: rev,
      transactions: s.transactions ?? 0,
      refundRate: s.transactions ? (s.refunds ?? 0) / s.transactions : 0,
      laborPercent: s.labor_percent == null ? 0 : toNum(s.labor_percent) / 100,
    };
  });

  const latest = chartSeries[chartSeries.length - 1];
  const laborPercentLatest = latest?.laborPercent ?? 0;

  // “Health score” 
  // Start from 80, penalize high labor% and refund rate a bit
  const healthScore = data.healthScore;
  const alerts = data.alerts ?? [];

  // reviews
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / reviews.length
      : null;

  return (
    <div className={styles.page}>
      <div className={styles.topline}>
        <Link href="/stores" className={styles.back}>← All stores</Link>
        {demoMode && <span className={styles.demoBadge}>Preview data</span>}
      </div>
      <div className={styles.header}>
        <div>
          <div className={styles.kicker}>Store Dashboard</div>
          <h1 className={styles.title}>{data.storeName ?? `Store ${data.storeId.slice(0, 8)}`}</h1>
          <div className={styles.sub}>
            Last {sales.length || 0} days of sales data
            {avgRating != null ? ` • Avg rating: ${avgRating.toFixed(2)}` : ""}
          </div>
        </div>

        <div className={styles.headerRight}>
          <HealthGauge score={healthScore} />
        </div>
      </div>

      <div className={styles.grid}>
        {/* KPI cards */}
        <div className={styles.cards}>
          <div className={styles.card}>
            <div className={styles.cardLabel}>Revenue</div>
            <div className={styles.cardValue}>{formatMoney(revenueTotal)}</div>
            <div className={styles.cardHint}>Sum over visible window</div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardLabel}>Transactions</div>
            <div className={styles.cardValue}>{txTotal.toLocaleString()}</div>
            <div className={styles.cardHint}>Sum over visible window</div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardLabel}>Labor %</div>
            <div className={styles.cardValue}>{formatPct(laborPercentLatest, 1)}</div>
            <div className={styles.cardHint}>Latest day with labor data</div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardLabel}>Refund Rate</div>
            <div className={styles.cardValue}>{formatPct(refundRate, 2)}</div>
            <div className={styles.cardHint}>Refunds / transactions</div>
          </div>
        </div>

          <ChartsClient
            series={chartSeries.map((x) => ({
              day: x.day,
              revenue: x.revenue,
              transactions: x.transactions,
            }))}
          />

          <div className={styles.panel}>
            <div className={styles.panelHeading}>
              <div className={styles.sectionTitle}>Recent feedback</div>
              <span className={styles.panelMeta}>{reviews.length} reviews</span>
            </div>
            <div className={styles.reviewList}>
              {reviews.map((review, index) => (
                <div className={styles.review} key={`${review.review_date}-${index}`}>
                  <div className={styles.stars}>{"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span></div>
                  <p>{review.review_text || "No written feedback."}</p>
                  <time>{new Date(`${review.review_date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
                </div>
              ))}
            </div>
          </div>

          {/* Alerts */}
          <div className={styles.panel}>
            <div className={styles.sectionTitle}>Alerts</div>
            {alerts.length === 0 ? (
              <div className={styles.muted}>No alerts triggered.</div>
            ) : (
              <ul className={styles.alertList}>
                {alerts.map((a, i) => (
            <li key={i} className={`${styles.alertItem} ${styles["lvl_" + a.level]}`}>
              <span className={styles.alertDot} />
              <span>{a.text}</span>
            </li>
                ))}
              </ul>
            )}
          </div>

        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <div className={styles.sectionTitle}>Recommended actions</div>
            <span className={styles.aiBadge}>Copilot</span>
          </div>
          {data.actionPlan.map((item) => (
            <div className={styles.planItem} key={item.priority}>
              <div className={styles.planTitle}>{item.priority}. {item.issue}</div>
              <div className={styles.planMeta}>{item.evidence}</div>
              <div className={styles.planStep}>Next step: {item.nextStep}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* export default async function StoreDashboard({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolved = await Promise.resolve(params);
  const storeId = resolved.id;

  if (!storeId) {
    return (
      <div style={{ padding: 24 }}>
        <h1>Missing store id</h1>
        <p>
          This page must be at <code>app/stores/[id]/page.tsx</code> and visited as{" "}
          <code>/stores/&lt;uuid&gt;</code>.
        </p>
      </div>
    );
  }

  const url = `${await baseUrl()}/api/stores/${storeId}/metrics`;
  const res = await fetch(url, { cache: "no-store" });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API metrics failed: ${res.status} ${text}`);
  }

  const data = await res.json();

  return (
    <div style={{ padding: 24 }}>
      <h1>Store Dashboard</h1>
      <pre>{JSON.stringify({ storeId, data }, null, 2)}</pre>
    </div>
  );
}
*/
//updates: added a whole new chart that shows the recent reviews for the store alongside its charts that shows the reviews, the dailys, and the kpis
//the reviews section shows the 10 most recent reviews for the inputed store with the date and the rating and the review text if there is any
