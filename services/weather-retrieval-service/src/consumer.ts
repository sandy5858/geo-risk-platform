import { consumer, producer } from "./config/kafka";
import { cellToLatLng } from "h3-js";
import { fetchWeather } from "./weather-retrieval";

const INPUT_TOPIC = "geo_coordinate_stream";
const OUTPUT_TOPIC = "weather_observation_stream";

export async function startConsumer() {
    await producer.connect();
    await consumer.connect();

    await consumer.subscribe({
        topic: INPUT_TOPIC,
        fromBeginning: true,
    });

    await consumer.run({
        eachMessage: async ({ message }) => {

            if (!message.value) {
                return;
            }

            const payload = JSON.parse(
                message.value.toString()
            );

            const { h3, date } = payload;

            const [latitude, longitude] = cellToLatLng(h3);

            const weather = await fetchWeather(
                latitude,
                longitude,
                date
            );

            await producer.send({
                topic: OUTPUT_TOPIC,
                messages: [
                    {
                        key: h3,
                        value: JSON.stringify({
                            h3,
                            latitude,
                            longitude,
                            date,
                            ...weather,
                        }),
                    },
                ],
            });

            console.log(`Processed ${h3}`);
        },
    });
}