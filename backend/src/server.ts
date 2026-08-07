import app from "./app";
import { connectRedis } from "./config/redis";
import { connectPostgres } from "./config/postgres";

const PORT = process.env.PORT || 8080;

async function startServer() {
  try {
    await connectPostgres();
    console.log("✅ Connected to PostgreSQL");

    await connectRedis();
    console.log("✅ Connected to Redis");

    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

startServer();