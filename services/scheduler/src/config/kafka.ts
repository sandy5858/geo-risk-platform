import { Kafka } from "kafkajs";
import "dotenv/config";

const brokers =
  process.env.KAFKA_BROKERS?.split(",") ?? ["localhost:9092"];

export const kafka = new Kafka({
  clientId: "scheduler",
  brokers,
});

export const producer = kafka.producer();