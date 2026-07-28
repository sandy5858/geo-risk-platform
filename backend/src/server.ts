import app from "./app";
import { connectRedis } from "./config/redis";

const PORT = process.env.PORT || 8080;

async function startServer() {
  try {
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