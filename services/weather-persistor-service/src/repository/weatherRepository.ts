import { pool } from "../config/postgres";
import { WeatherObservation } from "../interfaces/weather-persistor.interfaces";

export async function saveWeather(
    weather: WeatherObservation
): Promise<void> {

    await pool.query(
        `
        INSERT INTO weather_daily (
            h3_cell,
            observation_date,
            latitude,
            longitude,
            temperature_2m_mean,
            relative_humidity_2m_mean,
            pressure_msl_mean,
            wind_speed_10m_max,
            precipitation_sum
        )
        VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9
        )

        ON CONFLICT (h3_cell, observation_date)
        DO UPDATE SET

            latitude = EXCLUDED.latitude,
            longitude = EXCLUDED.longitude,
            temperature_2m_mean = EXCLUDED.temperature_2m_mean,
            relative_humidity_2m_mean = EXCLUDED.relative_humidity_2m_mean,
            pressure_msl_mean = EXCLUDED.pressure_msl_mean,
            wind_speed_10m_max = EXCLUDED.wind_speed_10m_max,
            precipitation_sum = EXCLUDED.precipitation_sum;
        `,
        [
            weather.h3,
            weather.date,
            weather.latitude,
            weather.longitude,
            weather.temperature_2m_mean,
            weather.relative_humidity_2m_mean,
            weather.pressure_msl_mean,
            weather.wind_speed_10m_max,
            weather.precipitation_sum,
        ]
    );
}