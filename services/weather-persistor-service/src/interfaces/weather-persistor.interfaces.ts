export interface WeatherObservation {
    h3: string;
    latitude: number;
    longitude: number;
    date: string;

    relative_humidity_2m_mean: number;
    precipitation_sum: number;
    wind_speed_10m_max: number;
    temperature_2m_mean: number;
    pressure_msl_mean: number;
}