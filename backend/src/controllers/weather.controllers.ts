import { Request, Response } from "express";
import { getWeatherByDate } from "../repository/weatherRepository";

export async function getWeather(req: Request, res: Response) {
    try {
        const { date } = req.query;

        if (!date || typeof date !== "string") {
            return res.status(400).json({
                message: "Query parameter 'date' is required."
            });
        }

        const weather = await getWeatherByDate(date);

        return res.status(200).json(weather);
    } catch (error) {
        console.error("Failed to fetch weather:", error);

        return res.status(500).json({
            message: "Internal Server Error"
        });
    }
}