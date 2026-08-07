import "dotenv/config";
import { Pool } from "pg";

export const pool = new Pool({
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT ?? "5432"),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

pool.on("connect", () => {
    console.log("Connected to PostgreSQL");
});

pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL error:", err);
});

export async function connectPostgres(): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("SELECT NOW()");
        console.log("PostgreSQL connection verified");
    } finally {
        client.release();
    }
}