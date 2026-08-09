// src/features/map/components/IndiaMap.tsx

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";

import "mapbox-gl/dist/mapbox-gl.css";

import {
    INDIA_MAP_STYLE,
    INDIA_MAP_CENTER,
    INDIA_MAP_ZOOM,
    INDIA_MAP_MIN_ZOOM,
    INDIA_MAP_MAX_ZOOM,
    INDIA_GEOJSON_PATH,
    INDIA_SOURCE_ID,
    INDIA_FILL_LAYER_ID,
    INDIA_BORDER_LAYER_ID,
    INDIA_FILL_OPACITY,
    INDIA_BORDER_WIDTH,
} from "../Common/Constants";
import H3Layer from "./H3Layer";
import {
    getIndiaH3CellLocations,
    WEATHER_PARAMETER_OPTIONS,
    type WeatherCellData,
    type WeatherParameterKey,
} from "../utils/h3Utilities";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

interface Location {
    latitude: number;
    longitude: number;
}

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function parseDateInput(value: string): Date {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export default function IndiaMap() {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const [map, setMap] = useState<mapboxgl.Map | null>(null);
    const [currentResolution, setCurrentResolution] = useState<number>(3);
    const [selectedParameter, setSelectedParameter] = useState<WeatherParameterKey>("temperature_2m_mean");
    const [selectedDate, setSelectedDate] = useState<string>(() => {
        const previousDate = new Date();
        previousDate.setDate(previousDate.getDate() - 1);
        return formatDate(previousDate);
    });
    const [h3LocationsByResolution, setH3LocationsByResolution] = useState<Record<number, Location[]>>({
        3: [],
        4: [],
    });
    const [weatherData, setWeatherData] = useState<WeatherCellData[]>([]);

    const getH3ResolutionForZoom = (zoom: number): number => (zoom <= 5 ? 3 : 4);

    useEffect(() => {
        const fetchWeatherData = async () => {
            try {
                setWeatherData([]);
                const response = await fetch(`/api/weather?date=${selectedDate}`);
                if (!response.ok) {
                    throw new Error(`Weather request failed with status ${response.status}`);
                }

                const weatherRows = await response.json();
                setWeatherData(Array.isArray(weatherRows) ? weatherRows : []);
            } catch (error) {
                console.error("Failed to fetch weather data:", error);
                setWeatherData([]);
            }
        };

        void fetchWeatherData();
    }, [selectedDate]);

    useEffect(() => {
        if (!mapContainerRef.current) return;

        const mapInstance = new mapboxgl.Map({
            container: mapContainerRef.current,
            style: INDIA_MAP_STYLE,
            center: INDIA_MAP_CENTER,
            zoom: INDIA_MAP_ZOOM,
            minZoom: INDIA_MAP_MIN_ZOOM,
            maxZoom: INDIA_MAP_MAX_ZOOM,
        });

        mapInstance.addControl(new mapboxgl.NavigationControl(), "top-right");
        mapInstance.on("zoomend", () => {
            setCurrentResolution(getH3ResolutionForZoom(mapInstance.getZoom()));
        });

        mapInstance.on("load", async () => {
            const response = await fetch(INDIA_GEOJSON_PATH);
            const indiaGeoJson = await response.json();

            mapInstance.addSource(INDIA_SOURCE_ID, {
                type: "geojson",
                data: indiaGeoJson,
            });

            mapInstance.addLayer({
                id: INDIA_FILL_LAYER_ID,
                type: "fill",
                source: INDIA_SOURCE_ID,
                paint: {
                    "fill-opacity": INDIA_FILL_OPACITY,
                },
            });

            mapInstance.addLayer({
                id: INDIA_BORDER_LAYER_ID,
                type: "line",
                source: INDIA_SOURCE_ID,
                paint: {
                    "line-width": INDIA_BORDER_WIDTH,
                },
            });

            setMap(mapInstance);
            setCurrentResolution(getH3ResolutionForZoom(mapInstance.getZoom()));

            try {
                const [res3Locations, res4Locations] = await Promise.all([
                    getIndiaH3CellLocations(4),
                    getIndiaH3CellLocations(5),
                ]);

                setH3LocationsByResolution({
                    3: res3Locations,
                    4: res4Locations,
                });
            } catch (error) {
                console.error("Failed to get India H3 cell locations:", error);
            }
        });

        return () => {
            mapInstance.remove();
        };
    }, []);

    const displayedLocations = h3LocationsByResolution[currentResolution] ?? [];

    const changeDateByDays = (delta: number) => {
        const nextDate = parseDateInput(selectedDate);
        nextDate.setDate(nextDate.getDate() + delta);
        setSelectedDate(formatDate(nextDate));
    };

    return (
        <div style={{ position: "relative", width: "100%", height: "100vh", overflow: "hidden" }}>
            <div
                ref={mapContainerRef}
                style={{
                    width: "100%",
                    height: "100vh",
                }}
            />
            <div
                style={{
                    position: "absolute",
                    top: 16,
                    left: 16,
                    zIndex: 10,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                }}
            >
                <div
                    style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "rgba(255, 255, 255, 0.95)",
                        boxShadow: "0 2px 10px rgba(15, 23, 42, 0.18)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                    }}
                >
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                        Date
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                            type="button"
                            onClick={() => changeDateByDays(-1)}
                            aria-label="Previous day"
                            style={{
                                border: "1px solid #cbd5e1",
                                borderRadius: 6,
                                background: "#fff",
                                width: 32,
                                height: 32,
                                cursor: "pointer",
                                fontSize: 16,
                                color: "#0f172a",
                            }}
                        >
                            ←
                        </button>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(event) => setSelectedDate(event.target.value)}
                            style={{
                                border: "1px solid #cbd5e1",
                                borderRadius: 6,
                                padding: "6px 8px",
                                background: "#fff",
                                color: "#0f172a",
                                minWidth: 140,
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => changeDateByDays(1)}
                            aria-label="Next day"
                            style={{
                                border: "1px solid #cbd5e1",
                                borderRadius: 6,
                                background: "#fff",
                                width: 32,
                                height: 32,
                                cursor: "pointer",
                                fontSize: 16,
                                color: "#0f172a",
                            }}
                        >
                            →
                        </button>
                    </div>
                </div>
                <div
                    style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "rgba(255, 255, 255, 0.95)",
                        boxShadow: "0 2px 10px rgba(15, 23, 42, 0.18)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                    }}
                >
                    <label htmlFor="weather-parameter" style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                        Weather parameter
                    </label>
                    <select
                        id="weather-parameter"
                        value={selectedParameter}
                        onChange={(event) => setSelectedParameter(event.target.value as WeatherParameterKey)}
                        style={{
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "6px 8px",
                            minWidth: 180,
                            background: "#fff",
                            color: "#0f172a",
                        }}
                    >
                        {WEATHER_PARAMETER_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            {map && displayedLocations.length > 0 && (
                <H3Layer
                    map={map}
                    locations={displayedLocations}
                    resolution={currentResolution}
                    weatherData={weatherData}
                    selectedParameter={selectedParameter}
                />
            )}
        </div>
    );
}