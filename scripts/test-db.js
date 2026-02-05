require("dotenv").config();
const pg = require("pg");

const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error("Missing DATABASE_URL. Check your .env file.");

async function main() {
  const { Client } = pg;

  const client = new Client({
    connectionString: DB_URL,
    ssl: { rejectUnauthorized: false }, // makes sure the db dosent fail
  });

  await client.connect();

  try {
    const extensions = await client.query(
      "select extname, extversion from pg_extension",
      []
    );
    console.log(extensions.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

main();
