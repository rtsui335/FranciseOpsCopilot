import { headers } from "next/headers";

async function baseUrl() {
  const h = headers();
  const host = (await h).get("host");
  const protocol =process.env.NODE_ENV === "development" ? "http" : "https";
  return `${protocol}://${host}`;
}

export default async function StoreDashboard({ params }: { params: { id: string } }) {
  const res = await fetch(`${baseUrl()}/api/stores/${params.id}/metrics`, {
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API metrics failed: ${res.status} ${text}`);
  }

  const data = await res.json();

  return (
    <div style={{ padding: 24 }}>
      <h1>Store Dashboard</h1>

      <h2>KPIs (last 14 days)</h2>
      <pre>{JSON.stringify(data.kpis, null, 2)}</pre>

      <h2>Sales (14 days)</h2>
      <pre>{JSON.stringify(data.sales, null, 2)}</pre>

      <h2>Labor (14 days)</h2>
      <pre>{JSON.stringify(data.labor, null, 2)}</pre>

      <h2>Recent Reviews</h2>
      <pre>{JSON.stringify(data.reviews, null, 2)}</pre>
    </div>
  );
}
