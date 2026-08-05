import { fetchWeatherApi } from "openmeteo";

export async function fetchWeather(
    latitude: number,
    longitude: number,
    date: string
) {
    const responses = await fetchWeatherApi(
        "https://archive-api.open-meteo.com/v1/archive",
        {
            latitude,
            longitude,
            start_date: date,
            end_date: date,
            daily: [
                "relative_humidity_2m_mean",
                "precipitation_sum",
                "wind_speed_10m_max",
                "temperature_2m_mean",
                "pressure_msl_mean",
            ],
        }
    );

    const response = responses[0];
    const daily = response?.daily();

    if (!daily) {
        throw new Error("Weather data not available for the requested date");
    }

    return {
        relative_humidity_2m_mean: daily.variables(0)?.valuesArray()?.[0] ?? null,
        precipitation_sum: daily.variables(1)?.valuesArray()?.[0] ?? null,
        wind_speed_10m_max: daily.variables(2)?.valuesArray()?.[0] ?? null,
        temperature_2m_mean: daily.variables(3)?.valuesArray()?.[0] ?? null,
        pressure_msl_mean: daily.variables(4)?.valuesArray()?.[0] ?? null,
    };
}