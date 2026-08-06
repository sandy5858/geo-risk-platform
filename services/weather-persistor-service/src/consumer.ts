import { consumer } from "./config/kafka";
import { saveWeather } from "./repository/weatherRepository";
import { WeatherObservation } from "./interfaces/weather-persistor.interfaces";

export async function startConsumer() {
    await consumer.connect();

    await consumer.subscribe({
        topic: "weather_observation_stream",
        fromBeginning: true,
    });

    await consumer.run({
        eachMessage: async ({ partition, message }) => {
            if (!message.value) return;

            const weather: WeatherObservation = JSON.parse(
                message.value.toString()
            );

            await saveWeather(weather);

            console.log(`[Partition ${partition}] Saved ${weather.h3} (${weather.date})`);
        },
    });
}