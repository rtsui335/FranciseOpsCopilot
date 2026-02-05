import { headers } from "next/headers";
import styles from "./Dashboard.module.css";
import ChartsClient from "./ChartsClient";

//setting each row type for sales and labor
//updates 1/29 - added types to sales labor reviews and metrics response
type SalesRow = {
  day: string; //Year month day
  revenue: string | number;
  transactions: number;
  refunds: number;
};

type LaborRow = {
  day: string; 
  labor_cost: string | number;
  labor_hours: string | number;
};

type ReviewRow = {
  review_date: string;
  rating: number;
  review_text?: string | null;
};

type MetricsResponse = {
  storeId: string;
  sales?: SalesRow[];
  labor?: LaborRow[];
  reviews?: ReviewRow[];
  [key: string]: any; // Allow other keys so it wont break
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
  if (score => 80) return "#22c55e";
  if (score => 60) return "#a3e635";
  if (score => 40) return "#facc15";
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
  params: { id: string };
}) {

  const resolved = await Promise.resolve(params);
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

  const url = `${await baseUrl()}/api/stores/${storeId}/metrics`;
  const res = await fetch(url, { cache: "no-store" });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API metrics failed: ${res.status} ${text}`);
  }

  const data = await res.json();

  //const data: MetricsResponse = await res.json(); (dont need this anymore as of 2/4)

  //calculates the sales based on given data
  const sales = data.sales ?? [];
  const labor = data.labor ?? [];
  const reviews = data.reviews ?? [];

  //KPI calculations section
  const revenueTotal = sales.reduce((sum, r) => sum + toNum(r.revenue), 0);
  const txTotal = sales.reduce((sum, r) => sum + (r.transactions ?? 0), 0);
  const refundsTotal = sales.reduce((sum, r) => sum + (r.refunds ?? 0), 0);
  const refundRate = txTotal > 0 ? refundsTotal / txTotal : 0;

  // labor percentage calculated by labor_cost / revenue (use the latest day where both exist)
  const laborByDay = new Map<string, LaborRow>();
  labor.forEach((l) => laborByDay.set(new Date(l.day).toISOString(), l));

  // Builds the chart series by day (from the sales)
  const chartSeries = sales.map((s) => {
    const dayIso = new Date(s.day).toISOString();
    const l = laborByDay.get(dayIso);
    const rev = toNum(s.revenue);
    const laborCost = l ? toNum(l.labor_cost) : 0;

    return {
      day: formatDayLabel(s.day),
      revenue: rev,
      transactions: s.transactions ?? 0,
      refundRate: s.transactions ? (s.refunds ?? 0) / s.transactions : 0,
      laborPercent: rev > 0 ? laborCost / rev : 0,
    };
  });

  const latest = chartSeries[chartSeries.length - 1];
  const laborPercentLatest = latest?.laborPercent ?? 0;

  // “Health score” 
  // Start from 80, penalize high labor% and refund rate a bit
  const healthScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(80 - laborPercentLatest * 40 - refundRate * 200)
    )
  );

  // alert buttons
  const alerts: { level: "high" | "medium" | "low"; text: string }[] = [];
  if (laborPercentLatest > 0.35) alerts.push({ level: "high", text: "Labor % is running high vs sales." });
  if (refundRate > 0.03) alerts.push({ level: "medium", text: "Refund rate is elevated." });
  if (txTotal > 0 && revenueTotal / txTotal < 15) alerts.push({ level: "low", text: "Average ticket size looks low." });

  // reviews
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / reviews.length
      : null;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <div className={styles.kicker}>Store Dashboard</div>
          <h1 className={styles.title}>Store {data.storeId}</h1>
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

          {/* Alerts */}
          <div className={styles.panel}>
            <div className={styles.sectionTitle}>Alerts</div>
            {alerts.length === 0 ? (
              <div className={styles.muted}>No alerts triggered.</div>
            ) : (
              <ul className={styles.alertList}>
                {alerts.map((a, i) => (
            <li key={i} className={`${styles.alertItem} ${styles["lvl_" + a.level]}`} style={{ color: 'red' }}>
              <span className={styles.alertDot} />
              <span>{a.text}</span>
            </li>
                ))}
              </ul>
            )}
          </div>

          {/* (This is a WIP) Action Plan (placeholder for now, will wire to the action plans later) */}
        <div className={styles.panel}>
          <div className={styles.sectionTitle}>AI Action Plan</div>

          <div className={styles.planItem}>
            <div className={styles.planTitle}>Reduce labor spend during slow hours</div>
            <div className={styles.planMeta}>
              Issue: Labor % high • Evidence: Latest labor % above threshold
            </div>
            <div className={styles.planStep}>Next step: compare labor schedule vs hourly sales for last 7 days.</div>
          </div>

          <div className={styles.planItem}>
            <div className={styles.planTitle}>Investigate refund causes</div>
            <div className={styles.planMeta}>
              Issue: Refund rate elevated • Evidence: Refunds/transactions trending up
            </div>
            <div className={styles.planStep}>Next step: sample refunded tickets and tag top reasons.</div>
          </div>

          <div className={styles.planItem}>
            <div className={styles.planTitle}>Review customer feedback themes</div>
            <div className={styles.planMeta}>
              Issue: Rating opportunities • Evidence: Recent review text available
            </div>
            <div className={styles.planStep}>Next step: run sentiment + topic tags over latest reviews.</div>
          </div>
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