import { headers } from "next/headers";

async function baseUrl() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) throw new Error("Missing Host header");
  return `${proto}://${host}`;
}

type Severity = "low" | "medium" | "high";

type MetricsResponse = {
  storeId: string;
  kpis: {
    total_revenue: string | number;
    total_transactions: string | number;
    labor_percent: string | number | null;
    refund_rate: string | number | null;
    avg_rating: string | number | null;
  } | null;

  sentiment: number | null;     // 0–5
  healthScore: number | null;   // 0–100

  alerts: Array<{ title: string; severity: Severity }>;
  actionPlan: Array<{
    priority: number;
    issue: string;
    evidence: string;
    nextStep: string;
  }>;
};

function toNum(v: any) {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : 0;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function severityColor(sev: Severity) {
  if (sev === "high") return "#ef4444";
  if (sev === "medium") return "#f59e0b";
  return "#22c55e";
}

function Card({
  title,
  value,
  sub,
  accent,
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent: string;
}) {
  return (
    <div
      style={{
        borderRadius: 14,
        padding: 14,
        background: "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 6 }}>{title}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            background: accent,
            boxShadow: `0 0 0 4px ${accent}22`,
          }}
        />
      </div>
      {sub ? <div style={{ marginTop: 6, fontSize: 12, opacity: 0.7 }}>{sub}</div> : null}
    </div>
  );
}

function Gauge({ score }: { score: number }) {
  // semi-circle gauge using conic-gradient + mask
  const s = clamp(score, 0, 100);
  const angle = (s / 100) * 180; // 0..180

  return (
    <div
      style={{
        borderRadius: 14,
        padding: 14,
        background: "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 10 }}>Store Health Score</div>

      <div style={{ position: "relative", width: "100%", maxWidth: 360, margin: "0 auto" }}>
        {/* Arc */}
        <div
          style={{
            width: "100%",
            aspectRatio: "2 / 1",
            borderTopLeftRadius: 999,
            borderTopRightRadius: 999,
            overflow: "hidden",
            background:
              "conic-gradient(from 180deg, #22c55e 0deg, #f59e0b 90deg, #ef4444 180deg)",
            maskImage: "radial-gradient(circle at 50% 100%, transparent 62%, black 63%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 100%, transparent 62%, black 63%)",
          }}
        />

        {/* Needle */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 0,
            width: 4,
            height: "52%",
            background: "white",
            transformOrigin: "bottom center",
            transform: `translateX(-50%) rotate(${angle - 90}deg)`,
            borderRadius: 999,
            boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 0,
            width: 14,
            height: 14,
            borderRadius: 999,
            transform: "translate(-50%, 50%)",
            background: "white",
            boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
          }}
        />

        {/* Score */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -8,
            textAlign: "center",
            fontSize: 44,
            fontWeight: 900,
            letterSpacing: -1,
          }}
        >
          {s}
        </div>
      </div>
    </div>
  );
}

export default async function StoreDashboard({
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
    throw new Error(`API /api/stores/[id]/metrics failed: ${res.status} ${text}`);
  }

  const data: MetricsResponse = await res.json();

  const k = data.kpis;
  const revenue = k ? toNum(k.total_revenue) : 0;
  const tx = k ? toNum(k.total_transactions) : 0;
  const laborPct = k?.labor_percent == null ? null : toNum(k.labor_percent);
  const refundRate = k?.refund_rate == null ? null : toNum(k.refund_rate);
  const sentiment = data.sentiment == null ? null : data.sentiment;
  const score = data.healthScore == null ? 0 : data.healthScore;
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
  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 28,
        color: "white",
        background:
          "radial-gradient(1000px 500px at 20% 10%, rgba(59,130,246,0.35), transparent 60%)," +
          "radial-gradient(900px 500px at 80% 20%, rgba(168,85,247,0.30), transparent 55%)," +
          "radial-gradient(900px 700px at 50% 90%, rgba(16,185,129,0.18), transparent 60%)," +
          "#0b1020",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: -0.8 }}>
            Franchise Ops <span style={{ color: "#60a5fa" }}>Copilot</span>
          </div>
          <div style={{ opacity: 0.7, fontSize: 13 }}>Score • Flag • Act</div>
        </div>

        {/* KPI row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
          <Card title="Revenue" value={`$${revenue.toLocaleString()}`} accent="#22c55e" />
          <Card title="Transactions" value={tx.toLocaleString()} accent="#60a5fa" />
          <Card title="Labor %" value={laborPct == null ? "—" : `${laborPct.toFixed(1)}%`} accent="#a78bfa" />
          <Card
            title="Refund Rate"
            value={refundRate == null ? "—" : `${(refundRate * 100).toFixed(2)}%`}
            accent="#ef4444"
          />
          <Card
            title="Sentiment"
            value={sentiment == null ? "—" : `${sentiment.toFixed(1)} ★`}
            accent="#f59e0b"
          />
          <Card title="Store" value={<span style={{ fontSize: 12 }}>{data.storeId.slice(0, 8)}…</span>} accent="#94a3b8" />
        </div>

        {/* Main grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 14, marginTop: 14 }}>
          {/* Left column */}
          <div style={{ display: "grid", gridTemplateRows: "auto auto", gap: 14 }}>
            <Gauge score={score} />

            {/* Alerts */}
            <div
              style={{
                borderRadius: 14,
                padding: 14,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 10 }}>Alerts</div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(data.alerts ?? []).slice(0, 6).map((a, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 10px",
                      borderRadius: 12,
                      background: "rgba(0,0,0,0.18)",
                      border: "1px solid rgba(255,255,255,0.10)",
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: severityColor(a.severity),
                        boxShadow: `0 0 0 4px ${severityColor(a.severity)}22`,
                      }}
                    />
                    <div style={{ flex: 1 }}>{a.title}</div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{a.severity}</div>
                  </div>
                ))}

                {(data.alerts ?? []).length === 0 && (
                  <div style={{ opacity: 0.7 }}>No alerts right now.</div>
                )}
              </div>
            </div>
          </div>

          {/* Right column: Action Plan */}
          <div
            style={{
              borderRadius: 14,
              padding: 14,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
              backdropFilter: "blur(10px)",
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 10 }}>AI Action Plan</div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(data.actionPlan ?? []).slice(0, 5).map((it) => (
                <div
                  key={it.priority}
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.10)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 999,
                        background: "rgba(255,255,255,0.14)",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      {it.priority}
                    </div>
                    <div style={{ fontWeight: 800 }}>{it.issue}</div>
                  </div>

                  <div style={{ marginTop: 8, fontSize: 13, opacity: 0.9 }}>
                    <span style={{ opacity: 0.75 }}>Evidence:</span> {it.evidence}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 13, opacity: 0.9 }}>
                    <span style={{ opacity: 0.75 }}>Next Step:</span> {it.nextStep}
                  </div>
                </div>
              ))}

              {(data.actionPlan ?? []).length === 0 && (
                <div style={{ opacity: 0.7 }}>No action plan yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

//updates: added a whole new chart that shows the recent reviews for the store alongside its charts that shows the reviews, the dailys, and the kpis
//the reviews section shows the 10 most recent reviews for the inputed store with the date and the rating and the review text if there is any