import { useEffect } from "react";
import type * as mapboxgl from "mapbox-gl";
import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import createH3Feature from "./H3Cell";
import {
    H3_FILL_COLOR,
    H3_FILL_OPACITY,
    H3_OUTLINE_COLOR,
    H3_OUTLINE_WIDTH,
    H3_FILL_LAYER_ID,
    H3_OUTLINE_LAYER_ID,
    H3_SOURCE_ID,
} from "../Common/Constants";
import { type WeatherCellData, type WeatherParameterKey } from "../utils/h3Utilities";

interface Location {
    latitude: number;
    longitude: number;
}

interface H3LayerProps {
    map: mapboxgl.Map;
    // Either provide a single location via latitude/longitude or multiple locations via `locations`.
    latitude?: number;
    longitude?: number;
    locations?: Location[];
    resolution: number;
    fillColor?: string;
    fillOpacity?: number;
    outlineColor?: string;
    outlineWidth?: number;
    weatherData?: WeatherCellData[];
    selectedParameter?: WeatherParameterKey;
}

export default function H3Layer({
    map,
    latitude,
    longitude,
    locations,
    resolution,
    fillColor = H3_FILL_COLOR,
    fillOpacity = H3_FILL_OPACITY,
    outlineColor = H3_OUTLINE_COLOR,
    outlineWidth = H3_OUTLINE_WIDTH,
    weatherData = [],
    selectedParameter = "temperature_2m_mean",
}: H3LayerProps) {
    useEffect(() => {
        const addH3Layer = () => {
            try {
                console.log("Adding/updating H3 layer(s)");

                const locs: Location[] = locations && locations.length ? locations : latitude && longitude ? [{ latitude, longitude }] : [] as Location[];

                if (!locs.length) {
                    console.warn("No locations provided for H3Layer");
                    return;
                }

                const features = locs.map((loc) => createH3Feature(loc, resolution, weatherData, selectedParameter));
                const uniqueFeatures = [...new Map(features.map((item) => [item.properties?.id, item])).values()];

                const geojson: FeatureCollection<Geometry, GeoJsonProperties> = {
                    type: "FeatureCollection",
                    features: uniqueFeatures,
                };

                const existingSource = map.getSource(H3_SOURCE_ID);
                if (existingSource && "setData" in existingSource) {
                    (existingSource as mapboxgl.GeoJSONSource).setData(geojson);
                } else {
                    map.addSource(H3_SOURCE_ID, {
                        type: "geojson",
                        data: geojson,
                    });
                }

                if (!map.getLayer(H3_FILL_LAYER_ID)) {
                    map.addLayer({
                        id: H3_FILL_LAYER_ID,
                        type: "fill",
                        source: H3_SOURCE_ID,
                        paint: {
                            "fill-color": [
                                "coalesce",
                                ["get", "fillColor"],
                                fillColor,
                            ],
                            "fill-opacity": [
                                "coalesce",
                                ["get", "fillOpacity"],
                                fillOpacity,
                            ],
                            "fill-color-transition": { duration: 500 },
                            "fill-opacity-transition": { duration: 500 },
                        },
                    });
                } else {
                    map.setPaintProperty(H3_FILL_LAYER_ID, "fill-color", [
                        "coalesce",
                        ["get", "fillColor"],
                        fillColor,
                    ]);
                    map.setPaintProperty(H3_FILL_LAYER_ID, "fill-opacity", [
                        "coalesce",
                        ["get", "fillOpacity"],
                        fillOpacity,
                    ]);
                }

                if (!map.getLayer(H3_OUTLINE_LAYER_ID)) {
                    map.addLayer({
                        id: H3_OUTLINE_LAYER_ID,
                        type: "line",
                        source: H3_SOURCE_ID,
                        paint: {
                            "line-color": outlineColor,
                            "line-width": outlineWidth,
                            "line-color-transition": { duration: 500 },
                            "line-width-transition": { duration: 500 },
                        },
                    });
                } else {
                    map.setPaintProperty(H3_OUTLINE_LAYER_ID, "line-color", outlineColor);
                    map.setPaintProperty(H3_OUTLINE_LAYER_ID, "line-width", outlineWidth);
                }

                console.log("H3 layers added/updated successfully");
            } catch (error) {
                console.error("Error adding/updating H3 layer(s):", error);
                setTimeout(addH3Layer, 500);
            }
        };

        console.log("H3Layer effect running, map loaded:", map.isStyleLoaded());
        addH3Layer();
    }, [map, latitude, longitude, locations, resolution, fillColor, fillOpacity, outlineColor, outlineWidth, weatherData, selectedParameter]);

    useEffect(() => {
        return () => {
            if (map.getLayer(H3_OUTLINE_LAYER_ID)) {
                map.removeLayer(H3_OUTLINE_LAYER_ID);
            }
            if (map.getLayer(H3_FILL_LAYER_ID)) {
                map.removeLayer(H3_FILL_LAYER_ID);
            }
            if (map.getSource(H3_SOURCE_ID)) {
                map.removeSource(H3_SOURCE_ID);
            }
        };
    }, [map]);

    return null;
}
