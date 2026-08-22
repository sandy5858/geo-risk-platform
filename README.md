# GeoGridAnalytics

## Overview

GeoGridAnalytics is a geospatial weather and risk platform for India built around H3 hex-cell indexing and event-driven ingestion.

The current implementation focuses on:
- ingesting historical weather data from Open-Meteo,
- mapping weather readings to H3 cells,
- persisting daily observations in Postgres,
- exposing weather data through a Node.js API,
- visualizing the data in a React + Mapbox dashboard.

The project is implemented as a TypeScript microservice architecture with Kafka, Redis, and Postgres working together for asynchronous processing.

---

## Current System Architecture

The system currently follows a practical ingestion-and-visualization pipeline:

1. Scheduler reads H3 cell IDs from Redis-backed sets
2. Scheduler publishes fetch jobs to the Kafka topic `geo_coordinate_stream`
3. `weather-retrieval-service` consumes those jobs
4. The service converts each H3 cell into latitude/longitude using `h3-js`
5. Open-Meteo is called for the requested date
6. The transformed weather payload is published to `weather_observation_stream`
7. `weather-persistor-service` consumes the stream and stores records in Postgres
8. The backend API serves weather data to the frontend for map rendering

This gives the platform a decoupled processing flow while remaining easy to extend for future risk scoring services.

---

## Key Components

### 1. Scheduler

Location: `services/scheduler`

Responsibilities:
- Connects to Redis and Kafka
- Reads H3 cell sets such as `h3:india:r3` and `h3:india:r4`
- Publishes one message per cell/date combination to `geo_coordinate_stream`
- Uses the previous day as the default fetch date

Example payload:
```json
{
  "h3": "845b5d1ffffffff",
  "date": "2026-08-19"
}
```

---

### 2. Weather Retrieval Service

Location: `services/weather-retrieval-service`

Responsibilities:
- Consumes `geo_coordinate_stream`
- Converts H3 cell IDs to centroids using `cellToLatLng()`
- Calls the Open-Meteo archive API
- Normalizes the weather payload into a single observation object
- Publishes to `weather_observation_stream`

Sample output payload:
```json
{
  "h3": "845b5d1ffffffff",
  "latitude": 12.97,
  "longitude": 77.59,
  "date": "2026-08-19",
  "temperature_2m_mean": 29.4,
  "relative_humidity_2m_mean": 72,
  "pressure_msl_mean": 1012,
  "wind_speed_10m_max": 18.2,
  "precipitation_sum": 0.4
}
```

---

### 3. Weather Persistor Service

Location: `services/weather-persistor-service`

Responsibilities:
- Consumes `weather_observation_stream`
- Stores normalized daily weather data in Postgres
- Enforces one record per H3 cell and date using a composite key

Current persisted table:
- `weather_daily`

Columns include:
- `h3_cell`
- `observation_date`
- `latitude`
- `longitude`
- `temperature_2m_mean`
- `relative_humidity_2m_mean`
- `pressure_msl_mean`
- `wind_speed_10m_max`
- `precipitation_sum`
- `created_at`
- `updated_at`

---

### 4. Backend API

Location: `backend`

Responsibilities:
- Exposes Express endpoints for the frontend
- Reads Redis-stored H3 sets
- Reads weather data from Postgres
- Serves map and weather queries

Current API routes:
- `POST /api/h3/load` — load H3 cells into a Redis set
- `GET /api/h3/by-key/:key` — fetch H3 cells by Redis key
- `GET /api/weather?date=YYYY-MM-DD` — fetch weather observations for a date

These routes support the map-driven weather dashboard.

---

## Kafka Topics

The project currently uses the following Kafka topics:

- `geo_coordinate_stream`
  - scheduler → retrieval workers
  - carries H3 cell + date jobs to fetch weather

- `weather_observation_stream`
  - retrieval workers → persistence layer
  - carries normalized weather observations for storage and downstream processing

This event-driven backbone keeps storage, fetch, and API layers loosely coupled.

---

## Redis and H3 Data Model

Redis is used as a lightweight coordinate index for H3 cells.

Current Redis keys:
- `h3:india:r3`
- `h3:india:r4`

These sets store India H3 cell IDs by resolution. The scheduler iterates through these sets and emits fetch events for each cell.

This keeps the platform flexible for different geospatial resolutions without requiring a full database index up front.

---

## Frontend

Location: `ui`

Technology stack:
- React
- TypeScript
- Vite
- Mapbox GL
- H3.js
- Turf.js
- Axios

Current UI behavior:
- Displays India on a Mapbox base map
- Loads H3 cell locations for geospatial overlays
- Lets users switch weather date
- Fetches daily weather data from the backend
- Renders weather values and map overlays according to selected cell resolution and parameter

The current frontend is a weather visualization dashboard rather than a full risk dashboard, which matches the present implementation state.

---

## Data Flow Summary

```text
Redis H3 sets
   ↓
Scheduler
   ↓
Kafka: geo_coordinate_stream
   ↓
weather-retrieval-service
   ↓
Kafka: weather_observation_stream
   ↓
weather-persistor-service
   ↓
Postgres: weather_daily
   ↓
Express backend
   ↓
React + Mapbox frontend
```

---

## Current Implementation Status

The project is currently in the data ingestion and geospatial visualization phase.

Completed areas:
- H3 cell generation and storage in Redis
- Daily weather fetch scheduling
- Kafka-based asynchronous processing
- Open-Meteo ingestion and transformation
- Postgres persistence of weather observations
- React/Mapbox visualization layer

Planned / next-phase areas:
- risk score computation engine
- risk aggregation tables
- alerting and threshold logic
- richer dashboard panels for risk analytics
- production hardening for retries, backoff, and monitoring

---

## Development Principles Reflected in the Codebase

- TypeScript across backend and services
- Small, focused service boundaries
- Kafka for async decoupling between producer and consumer
- Redis for in-memory geospatial cell lookup
- Postgres as the durable source of weather observations
- H3-based spatial indexing for geofenced data analysis
- Frontend-first visualization of weather data for operational decision support

---

## Future Expansion

The current architecture is a strong base for extending into a full risk analytics platform. The next natural evolution is to add a dedicated risk engine that subscribes to `weather_observation_stream`, computes flood/heat/storm risk metrics, and writes those scores to a separate risk table.

That would allow the platform to move from raw weather telemetry to operational risk intelligence without changing the ingestion pipeline.
