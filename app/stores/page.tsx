import Link from "next/link";
import { getPool } from "@lib/db";
import { demoStores } from "@lib/demo-data";
import styles from "./Stores.module.css";

export const dynamic = "force-dynamic";

type Store = {
  id: string;
  name: string;
  location: string | null;
  created_at: string;
};

export default async function StoresPage() {
  let stores: Store[];
  let demoMode = false;
  try {
    const result = await getPool().query<Store>(
      "SELECT id, name, location, created_at FROM stores ORDER BY created_at DESC"
    );
    stores = result.rows;
  } catch (error) {
    console.warn("Database unavailable; showing demo stores.", error);
    stores = demoStores;
    demoMode = true;
  }

  return (
    <main className={styles.page}>
      <div className={styles.eyebrow}>Portfolio overview</div>
      <div className={styles.hero}>
        <h1 className={styles.title}>Every location.<br />One clear view.</h1>
        <p className={styles.intro}>Spot performance shifts, understand what needs attention, and turn operational signals into focused next steps.</p>
      </div>
      {demoMode && <div className={styles.notice}><span className={styles.noticeDot} /> Preview mode — sample locations are shown while the database is offline.</div>}
      <div className={styles.grid}>
        {stores.map((s) => (
          <Link className={styles.card} href={`/stores/${s.id}`} key={s.id}>
              <span className={styles.status}>Reporting normally</span>
              <h2 className={styles.storeName}>{s.name}</h2>
              <div className={styles.location}>{s.location ?? "Location not set"}</div>
              <span className={styles.open} aria-hidden="true">→</span>
            </Link>
        ))}
      </div>
    </main>
  );
}

//goal of this should be clicking on stores should take you to store/id page
