type Store = {
  id: string;
  name: string;
  location: string | null;
  created_at: string;
};

export default async function StoresPage() {
  const res = await fetch("http://localhost:3000/api/stores", {
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API /api/stores failed: ${res.status} ${text}`);
  }

  const stores: Store[] = await res.json();

  return (
    <div style={{ padding: 24 }}>
      <h1>Stores</h1>
      <ul>
        {stores.map((s) => (
          <li key={s.id}>
            <a href={`/stores/${s.id}`}>
              {s.name}{s.location ? ` — ${s.location}` : ""}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
