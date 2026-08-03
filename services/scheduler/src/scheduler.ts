import { producer } from "./config/kafka";
import { redis } from "./config/redis";

const REDIS_KEYS = ["h3:india:r3", "h3:india:r4"];
const TOPIC = "geo_coordinate_stream";

export async function runScheduler() {
  await redis.connect();
  await producer.connect();

  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const date = yesterday.toISOString().split("T")[0];
    let totalPublished = 0;

    for (const redisKey of REDIS_KEYS) {
      const h3Cells = await redis.sMembers(redisKey);

      for (const h3 of h3Cells) {
        await producer.send({
          topic: TOPIC,
          messages: [
            {
              key: h3,
              value: JSON.stringify({
                h3,
                date,
              }),
            },
          ],
        });
      }

      totalPublished += h3Cells.length;
    }

    console.log(`Published ${totalPublished} messages.`);
  } finally {
    await producer.disconnect();
    await redis.disconnect();
  }
}