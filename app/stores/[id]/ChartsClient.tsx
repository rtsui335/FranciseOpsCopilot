"use client";
/* if (!series || series.length === 0) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div style={{ height: 260, borderRadius: 14, padding: 14, background: "rgba(15,23,42,0.55)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Revenue trend</div>
        <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>No sales data yet.</div>
      </div>
      <div style={{ height: 260, borderRadius: 14, padding: 14, background: "rgba(15,23,42,0.55)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Transactions trend</div>
        <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>No transactions data yet.</div>
      </div>
    </div>
  );
} */
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const tickStyle = {fill: "rgba(255,255,255,0.75)", fontSize:12};
const gridStroke = "rgba(255,255,255,0.12)"
export default function ChartsClient({ series }: { series: { day: string; revenue: number; transactions: number }[] }) {
  if (!series || series.length === 0) {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ height: 260, borderRadius: 14, padding: 14, background: "rgba(15,23,42,0.55)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ fontWeight: 800, marginBottom: 10 }}>Revenue trend</div>
          <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>No sales data yet.</div>
        </div>
        <div style={{ height: 260, borderRadius: 14, padding: 14, background: "rgba(15,23,42,0.55)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ fontWeight: 800, marginBottom: 10 }}>Transactions trend</div>
          <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>No transactions data yet.</div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
    {/* Revenue section */}
    <div
      style={{
        borderRadius: 14,
        padding: 14,
        background: "rgba(0,0,0,0.25)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 12px 30px rgba(0,0,0,0.30)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: "rgba(255,255,255,0.9)" }}>
        Revenue trend
      </div>
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis dataKey="day" tick={tickStyle} axisLine={{ stroke: gridStroke }} tickLine={{ stroke: gridStroke }} />
            <YAxis tick={tickStyle} axisLine={{ stroke: gridStroke }} tickLine={{ stroke: gridStroke }} />
            <Tooltip
              contentStyle={{
                background: "rgba(0,0,0,0.85)",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 12,
                color: "white",
              }}
              labelStyle={{ color: "rgba(255,255,255,0.8)" }}
              itemStyle={{ color: "white" }}
            />
            <Line type="monotone" dataKey="revenue" stroke="rgba(255,255,255,0.95)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>

    {/* transactions section*/}
    <div
      style={{
        borderRadius: 14,
        padding: 14,
        background: "rgba(0,0,0,0.25)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 12px 30px rgba(0,0,0,0.30)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: "rgba(255,255,255,0.9)" }}>
        Transactions trend
      </div>
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis dataKey="day" tick={tickStyle} axisLine={{ stroke: gridStroke }} tickLine={{ stroke: gridStroke }} />
            <YAxis tick={tickStyle} axisLine={{ stroke: gridStroke }} tickLine={{ stroke: gridStroke }} />
            <Tooltip
              contentStyle={{
                background: "rgba(0,0,0,0.85)",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 12,
                color: "white",
              }}
              labelStyle={{ color: "rgba(255,255,255,0.8)" }}
              itemStyle={{ color: "white" }}
            />
            <Line type="monotone" dataKey="transactions" stroke="rgba(255,255,255,0.95)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);
}
    /*<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div style={{ border: "1px solid #e2e8f0", borderRadius: 14, padding: 14, background: "#fff" }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Revenue trend</div>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ border: "1px solid #e2e8f0", borderRadius: 14, padding: 14, background: "#fff" }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Transactions trend</div>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="transactions" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
*/