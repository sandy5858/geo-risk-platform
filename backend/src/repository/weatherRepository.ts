import { pool } from "../config/postgres";

export async function getWeatherByDate(date: string) {
    const { rows } = await pool.query(
        `
        SELECT
            h3_cell,
            latitude,
            longitude,
            observation_date,
            temperature_2m_mean,
            relative_humidity_2m_mean,
            pressure_msl_mean,
            wind_speed_10m_max,
            precipitation_sum
        FROM weather_daily
        WHERE observation_date = $1
        ORDER BY h3_cell
        `,
        [date]
    );

    return rows;
}