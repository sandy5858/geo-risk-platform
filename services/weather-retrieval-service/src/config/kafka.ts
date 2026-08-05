import { Kafka } from "kafkajs";
import "dotenv/config";

const brokers =
  process.env.KAFKA_BROKERS?.split(",") ?? ["localhost:9092"];

export const kafka = new Kafka({
  clientId: "weather-retrieval-service",
  brokers,
});

export const consumer = kafka.consumer({
    groupId: "weather-retrieval-service",
});

export const producer = kafka.producer();