import { polygonToCells, cellToLatLng } from "h3-js";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";

export type WeatherParameterKey =
    | "temperature_2m_mean"
    | "precipitation_sum"
    | "wind_speed_10m_max"
    | "relative_humidity_2m_mean"
    | "pressure_msl_mean";

export interface WeatherCellData {
    h3_cell: string;
    temperature_2m_mean?: number | null;
    precipitation_sum?: number | null;
    wind_speed_10m_max?: number | null;
    relative_humidity_2m_mean?: number | null;
    pressure_msl_mean?: number | null;
}

interface Location {
    latitude: number;
    longitude: number;
}

export const WEATHER_PARAMETER_OPTIONS: Array<{ value: WeatherParameterKey; label: string }> = [
    { value: "temperature_2m_mean", label: "Temperature" },
    { value: "precipitation_sum", label: "Precipitation" },
    { value: "wind_speed_10m_max", label: "Wind" },
    { value: "relative_humidity_2m_mean", label: "Humidity" },
    { value: "pressure_msl_mean", label: "Pressure" },
];

const WEATHER_COLOR_STOPS: Record<WeatherParameterKey, readonly [readonly number[], readonly number[], readonly number[]]> = {
    temperature_2m_mean: [
        [255, 243, 224],
        [255, 179, 71],
        [230, 81, 0],
    ],
    precipitation_sum: [
        [239, 246, 255],
        [96, 165, 250],
        [37, 99, 235],
    ],
    wind_speed_10m_max: [
        [240, 253, 250],
        [45, 212, 191],
        [13, 148, 136],
    ],
    relative_humidity_2m_mean: [
        [240, 253, 244],
        [74, 222, 128],
        [22, 101, 52],
    ],
    pressure_msl_mean: [
        [250, 245, 255],
        [192, 132, 252],
        [109, 40, 217],
    ],
};

const WEATHER_VALUE_RANGES: Record<WeatherParameterKey, { min: number; max: number }> = {
    temperature_2m_mean: { min: 0, max: 40 },
    precipitation_sum: { min: 0, max: 80 },
    wind_speed_10m_max: { min: 0, max: 30 },
    relative_humidity_2m_mean: { min: 0, max: 100 },
    pressure_msl_mean: { min: 950, max: 1050 },
};

function interpolateColor(start: readonly number[], end: readonly number[], ratio: number): string {
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const channelValues = start.map((startValue, index) => {
        const endValue = end[index];
        return Math.round(startValue + (endValue - startValue) * clampedRatio);
    });

    return `rgb(${channelValues.join(",")})`;
}

function getColorForRatio(colorStops: readonly [readonly number[], readonly number[], readonly number[]], ratio: number): string {
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    return interpolateColor(colorStops[0], colorStops[2], clampedRatio);
}

export function getWeatherFillColor(
    value: number | null | undefined,
    parameter: WeatherParameterKey,
    datasetValues: number[] = []
): string {
    const colorStops = WEATHER_COLOR_STOPS[parameter];

    if (typeof value !== "number" || !Number.isFinite(value)) {
        return `rgb(${colorStops[0].join(",")})`;
    }

    const dataValues = datasetValues.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
    const range = dataValues.length > 0
        ? {
            min: Math.min(...dataValues),
            max: Math.max(...dataValues),
        }
        : WEATHER_VALUE_RANGES[parameter];

    const safeMax = range.max - range.min === 0 ? range.min + 1 : range.max;
    const ratio = (value - range.min) / (safeMax - range.min);

    return getColorForRatio(colorStops, ratio);
}

export function getWeatherFillOpacity(
    value: number | null | undefined,
    parameter: WeatherParameterKey,
    datasetValues: number[] = []
): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
        return 0.2;
    }

    const dataValues = datasetValues.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
    const range = dataValues.length > 0
        ? {
            min: Math.min(...dataValues),
            max: Math.max(...dataValues),
        }
        : WEATHER_VALUE_RANGES[parameter];

    const safeMax = range.max - range.min === 0 ? range.min + 1 : range.max;
    const ratio = (value - range.min) / (safeMax - range.min);

    return Number((0.2 + Math.max(0, Math.min(1, ratio)) * 0.75).toFixed(2));
}

/**
 * Fetch and dissolve India GeoJSON, then get all H3 cells covering India with their centers
 * @param resolution H3 resolution level (0-15, where higher numbers are more granular)
 * @returns Array of locations representing H3 cell centers covering India
 */
export async function getIndiaH3CellLocations(
    resolution: number
): Promise<Location[]> {
    try {
        // Fetch the India GeoJSON
        const response = await fetch("/india.geojson");
        const geojson = (await response.json()) as FeatureCollection<
            Polygon | MultiPolygon
        >;

        if (!geojson.features || geojson.features.length === 0) {
            throw new Error("GeoJSON has no features");
        }

        // Collect all H3 cells from all features
        const allH3Cells = new Set<string>();

        for (const feature of geojson.features) {
            if (!feature.geometry) continue;

            const coords = feature.geometry.coordinates;

            try {
                if (feature.geometry.type === "Polygon") {
                    // Polygon coordinates are [ring, hole, hole, ...]
                    const cells = polygonToCells(coords as number[][][], resolution, true);
                    cells.forEach((cell) => allH3Cells.add(cell));
                } else if (feature.geometry.type === "MultiPolygon") {
                    // MultiPolygon coordinates are [[ring, hole, ...], [ring, hole, ...], ...]
                    const polygons = coords as number[][][][];
                    for (const polygon of polygons) {
                        const cells = polygonToCells(polygon, resolution, true);
                        cells.forEach((cell) => allH3Cells.add(cell));
                    }
                }
            } catch (featureError) {
                console.warn(
                    `Warning: Could not process feature, continuing:`,
                    featureError
                );
            }
        }

        if (allH3Cells.size === 0) {
            throw new Error("No H3 cells generated from any features");
        }

        // Convert H3 cell indices to locations (cell centers)
        const locations = Array.from(allH3Cells).map((cellIndex) => {
            const [latitude, longitude] = cellToLatLng(cellIndex);
            return { latitude, longitude };
        });

        console.log(
            `Generated ${locations.length} H3 cell centers at resolution ${resolution} for India`
        );

        return locations;
    } catch (error) {
        console.error("Error getting India H3 cell locations:", error);
        throw error;
    }
}