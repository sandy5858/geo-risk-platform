import { latLngToCell, cellToBoundary } from "h3-js";
import type { Feature, GeoJsonProperties, Polygon } from "geojson";
import {
    getWeatherFillColor,
    getWeatherFillOpacity,
    type WeatherCellData,
    type WeatherParameterKey,
} from "../utils/h3Utilities";

interface Location {
    latitude: number;
    longitude: number;
}

export default function createH3Feature(
    location: Location,
    resolution: number,
    weatherData?: WeatherCellData[],
    selectedParameter: WeatherParameterKey = "temperature_2m_mean"
): Feature<Polygon, GeoJsonProperties> {
    const h3Index = latLngToCell(location.latitude, location.longitude, resolution);
    const boundary = cellToBoundary(h3Index);
    const ring = boundary.map(([lat, lng]) => [lng, lat]);
    ring.push(ring[0]);

    const matchingWeatherEntry = weatherData?.find((entry) => entry.h3_cell === h3Index);
    const rawValue = matchingWeatherEntry?.[selectedParameter];
    const weatherValue = typeof rawValue === "number" ? rawValue : null;
    const datasetValues = (weatherData ?? [])
        .map((entry) => entry[selectedParameter])
        .filter((value): value is number => typeof value === "number");
    const fillColor = getWeatherFillColor(weatherValue, selectedParameter, datasetValues);
    const fillOpacity = getWeatherFillOpacity(weatherValue, selectedParameter, datasetValues);

    const feature: Feature<Polygon, GeoJsonProperties> = {
        type: "Feature",
        properties: {
            id: h3Index,
            h3: h3Index,
            fillColor,
            fillOpacity,
            weatherParameter: selectedParameter,
            weatherValue: weatherValue ?? null,
        },
        geometry: {
            type: "Polygon",
            coordinates: [ring],
        },
    };

    return feature;
}
