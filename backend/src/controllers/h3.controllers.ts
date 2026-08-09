import { Request, Response } from "express";
import { redis } from "../config/redis";

export async function loadH3Cells(
    req: Request,
    res: Response
) {
    const cells: string[] = req.body.cells;
    const key: string = req.body.key;

    const pipeline = redis.multi();

    for (const cell of cells) {
        pipeline.sAdd(key, cell);
    }

    await pipeline.exec();

    res.json({
        inserted: cells.length
    });
}

export async function getH3CellsByKey(
    req: Request,
    res: Response
) {
    const keyParam = req.params.key;
    const key = Array.isArray(keyParam) ? keyParam[0] : keyParam;

    if (!key) {
        res.status(400).json({ error: "Redis key is required" });
        return;
    }

    try {
        const cells = await redis.sMembers(key);

        res.json({
            key,
            cells
        });
    } catch (error) {
        console.error(`Error fetching H3 cells for Redis key ${key}:`, error);
        res.status(500).json({ error: "Failed to fetch H3 cells" });
    }
}